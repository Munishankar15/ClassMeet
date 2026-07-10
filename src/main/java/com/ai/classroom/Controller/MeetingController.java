package com.ai.classroom.Controller;

import com.ai.classroom.Entity.*;
import com.ai.classroom.Repository.*;
import com.ai.classroom.Service.AiService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequestMapping("/api/meetings")
@CrossOrigin(origins = "*")
public class MeetingController {

    @Autowired
    private MeetingRepository meetingRepository;

    @Autowired
    private MeetingParticipantRepository participantRepository;

    @Autowired
    private MeetingChatRepository chatRepository;

    @Autowired
    private MeetingMaterialRepository materialRepository;

    @Autowired
    private MeetingRecordingRepository recordingRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ClassroomRepository classroomRepository;

    @Autowired
    private StudentClassroomRepository studentClassroomRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private AiService aiService;

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @PostMapping("/create")
    public ResponseEntity<?> createMeeting(@RequestBody Meeting meeting, Principal principal) {
        try {
            User user = userRepository.findByEmail(principal.getName()).orElseThrow();
            if (!"ROLE_STAFF".equals(user.getRole())) {
                return ResponseEntity.status(403).body("Only staff can create meetings.");
            }

            Classroom classroom = classroomRepository.findById(meeting.getClassroomId())
                    .orElseThrow(() -> new RuntimeException("Classroom not found"));

            meeting.setClassroomName(classroom.getName());
            meeting.setSubject(classroom.getSubject());
            meeting.setStatus("SCHEDULED");
            meeting.setAttendanceEnabled(false);

            Meeting saved = meetingRepository.save(meeting);

            // Create notification for all enrolled students
            List<StudentClassroom> enrollments = studentClassroomRepository.findByClassroomId(classroom.getId());
            for (StudentClassroom enrollment : enrollments) {
                Notification notif = new Notification();
                notif.setRecipientId(enrollment.getStudentId());
                notif.setType("ALERT");
                notif.setMessage("A new class meeting '" + saved.getMeetingName() + "' has been scheduled for " + saved.getMeetingDate().toString());
                notif.setClassroomId(classroom.getId());
                notif.setCreatedAt(LocalDateTime.now());
                notificationRepository.save(notif);
            }

            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/start/{id}")
    public ResponseEntity<?> startMeeting(@PathVariable Long id, Principal principal) {
        try {
            User user = userRepository.findByEmail(principal.getName()).orElseThrow();
            if (!"ROLE_STAFF".equals(user.getRole())) {
                return ResponseEntity.status(403).body("Only staff can start meetings.");
            }

            Meeting meeting = meetingRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Meeting not found"));

            meeting.setStatus("LIVE");
            Meeting updated = meetingRepository.save(meeting);

            // Send notification to enrolled students that the meeting is now LIVE
            List<StudentClassroom> enrollments = studentClassroomRepository.findByClassroomId(meeting.getClassroomId());
            for (StudentClassroom enrollment : enrollments) {
                Notification notif = new Notification();
                notif.setRecipientId(enrollment.getStudentId());
                notif.setType("ALERT");
                notif.setMessage("The class meeting '" + meeting.getMeetingName() + "' is now LIVE! Click here to join.");
                notif.setClassroomId(meeting.getClassroomId());
                notif.setCreatedAt(LocalDateTime.now());
                notificationRepository.save(notif);
            }

            // Also broadcast a WebSocket event
            messagingTemplate.convertAndSend("/topic/classroom/" + meeting.getClassroomId() + "/meet", Map.of(
                "action", "START",
                "meetingId", id,
                "meetingName", meeting.getMeetingName()
            ));

            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/end/{id}")
    public ResponseEntity<?> endMeeting(@PathVariable Long id, Principal principal) {
        try {
            User user = userRepository.findByEmail(principal.getName()).orElseThrow();
            if (!"ROLE_STAFF".equals(user.getRole())) {
                return ResponseEntity.status(403).body("Only staff can end meetings.");
            }

            Meeting meeting = meetingRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Meeting not found"));

            meeting.setStatus("ENDED");
            meeting.setAttendanceEnabled(false);
            Meeting updated = meetingRepository.save(meeting);

            // Update all active participants' status to LEFT and log leaveTime
            List<MeetingParticipant> activeParticipants = participantRepository.findByMeetingIdAndConnectionStatus(id, "CONNECTED");
            LocalDateTime now = LocalDateTime.now();
            for (MeetingParticipant participant : activeParticipants) {
                participant.setConnectionStatus("LEFT");
                participant.setLeaveTime(now);
                long minutes = ChronoUnit.MINUTES.between(participant.getJoinTime(), now);
                participant.setDuration((int) minutes);
                participantRepository.save(participant);
            }

            // Broadcast websocket event
            messagingTemplate.convertAndSend("/topic/meeting/" + id + "/state", Map.of(
                "action", "END",
                "meetingId", id
            ));

            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/classroom/{id}")
    public ResponseEntity<?> getMeetingsByClassroom(@PathVariable Long id) {
        try {
            List<Meeting> meetings = meetingRepository.findByClassroomId(id);
            return ResponseEntity.ok(meetings);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/join/{id}")
    public ResponseEntity<?> joinMeeting(@PathVariable Long id, Principal principal) {
        try {
            User user = userRepository.findByEmail(principal.getName()).orElseThrow();
            Meeting meeting = meetingRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Meeting not found"));

            if (!"LIVE".equals(meeting.getStatus())) {
                return ResponseEntity.badRequest().body("Meeting is not active.");
            }

            Optional<MeetingParticipant> existing = participantRepository.findByMeetingIdAndUserId(id, user.getId());
            MeetingParticipant participant;
            if (existing.isPresent()) {
                participant = existing.get();
            } else {
                participant = new MeetingParticipant();
                participant.setMeetingId(id);
                participant.setUserId(user.getId());
                participant.setName(user.getName() != null ? user.getName() : user.getEmail());
                participant.setRole("ROLE_STAFF".equals(user.getRole()) ? "STAFF" : "STUDENT");
            }

            participant.setJoinTime(LocalDateTime.now());
            participant.setConnectionStatus("CONNECTED");
            MeetingParticipant saved = participantRepository.save(participant);

            // Broadcast join event
            messagingTemplate.convertAndSend("/topic/meeting/" + id + "/state", Map.of(
                "action", "JOIN",
                "userId", user.getId(),
                "userName", participant.getName(),
                "userRole", participant.getRole()
            ));

            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/leave/{id}")
    public ResponseEntity<?> leaveMeeting(@PathVariable Long id, Principal principal) {
        try {
            User user = userRepository.findByEmail(principal.getName()).orElseThrow();
            MeetingParticipant participant = participantRepository.findByMeetingIdAndUserId(id, user.getId())
                    .orElseThrow(() -> new RuntimeException("Participant record not found"));

            LocalDateTime now = LocalDateTime.now();
            participant.setLeaveTime(now);
            participant.setConnectionStatus("LEFT");
            long minutes = ChronoUnit.MINUTES.between(participant.getJoinTime(), now);
            participant.setDuration((int) minutes);
            MeetingParticipant saved = participantRepository.save(participant);

            // Broadcast leave event
            messagingTemplate.convertAndSend("/topic/meeting/" + id + "/state", Map.of(
                "action", "LEAVE",
                "userId", user.getId(),
                "userName", participant.getName()
            ));

            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/{id}/materials")
    public ResponseEntity<?> shareMaterial(@PathVariable Long id, @RequestBody MeetingMaterial material, Principal principal) {
        try {
            User user = userRepository.findByEmail(principal.getName()).orElseThrow();
            material.setMeetingId(id);
            material.setUploadedBy(user.getName() != null ? user.getName() : user.getEmail());
            material.setCreatedAt(LocalDateTime.now());
            MeetingMaterial saved = materialRepository.save(savedMaterialFields(material));

            // Broadcast new material via websocket
            messagingTemplate.convertAndSend("/topic/meeting/" + id + "/state", Map.of(
                "action", "MATERIAL",
                "material", saved
            ));

            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    private MeetingMaterial savedMaterialFields(MeetingMaterial source) {
        MeetingMaterial m = new MeetingMaterial();
        m.setMeetingId(source.getMeetingId());
        m.setTitle(source.getTitle());
        m.setType(source.getType());
        m.setFileUrl(source.getFileUrl());
        m.setLinkUrl(source.getLinkUrl());
        m.setUploadedBy(source.getUploadedBy());
        return m;
    }

    @GetMapping("/{id}/materials")
    public ResponseEntity<?> getMeetingMaterials(@PathVariable Long id) {
        try {
            List<MeetingMaterial> materials = materialRepository.findByMeetingIdOrderByCreatedAtAsc(id);
            return ResponseEntity.ok(materials);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/{id}/chats")
    public ResponseEntity<?> getMeetingChats(@PathVariable Long id) {
        try {
            List<MeetingChat> chats = chatRepository.findByMeetingIdOrderByTimestampAsc(id);
            return ResponseEntity.ok(chats);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/{id}/ai-doubt")
    public ResponseEntity<?> askDoubt(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        try {
            String question = (String) body.get("question");
            List<Map<String, String>> history = (List<Map<String, String>>) body.get("history");
            String answer = aiService.askDoubt(question, history);
            return ResponseEntity.ok(Map.of("answer", answer));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/{id}/recording")
    public ResponseEntity<?> saveRecording(@PathVariable Long id, @RequestBody MeetingRecording recording, Principal principal) {
        try {
            User user = userRepository.findByEmail(principal.getName()).orElseThrow();
            if (!"ROLE_STAFF".equals(user.getRole())) {
                return ResponseEntity.status(403).body("Only staff can save recordings.");
            }

            recording.setMeetingId(id);
            recording.setCreatedAt(LocalDateTime.now());
            MeetingRecording saved = recordingRepository.save(recording);

            // Update meeting fields
            Meeting meeting = meetingRepository.findById(id).orElseThrow();
            meeting.setRecordingUrl(saved.getRecordingUrl());
            meeting.setRecordingDuration(saved.getDuration());
            meetingRepository.save(meeting);

            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/{id}/participants")
    public ResponseEntity<?> getMeetingParticipants(@PathVariable Long id) {
        try {
            List<MeetingParticipant> participants = participantRepository.findByMeetingId(id);
            return ResponseEntity.ok(participants);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
