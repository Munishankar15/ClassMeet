package com.ai.classroom.Controller;

import com.ai.classroom.Entity.Announcement;
import com.ai.classroom.Repository.AnnouncementRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/announcements")
@CrossOrigin(origins = "*")
public class AnnouncementController {

    @Autowired
    private AnnouncementRepository announcementRepository;

    @Autowired
    private com.ai.classroom.Repository.StudentClassroomRepository studentClassroomRepository;

    @Autowired
    private com.ai.classroom.Repository.NotificationRepository notificationRepository;

    @Autowired
    private com.ai.classroom.Repository.ClassroomRepository classroomRepository;

    @GetMapping("/classroom/{classroomId}")
    public ResponseEntity<List<Announcement>> getAnnouncementsForClassroom(@PathVariable Long classroomId) {
        return ResponseEntity.ok(announcementRepository.findByClassroomIdOrderByCreatedAtDesc(classroomId));
    }

    @PostMapping
    public ResponseEntity<Announcement> createAnnouncement(@RequestBody Announcement announcement) {
        Announcement saved = announcementRepository.save(announcement);
        
        try {
            com.ai.classroom.Entity.Classroom classroom = classroomRepository.findById(saved.getClassroomId()).orElse(null);
            String className = classroom != null ? classroom.getName() : "Classroom";
            
            List<com.ai.classroom.Entity.StudentClassroom> students = studentClassroomRepository.findByClassroomId(saved.getClassroomId());
            for (com.ai.classroom.Entity.StudentClassroom sc : students) {
                com.ai.classroom.Entity.Notification notification = new com.ai.classroom.Entity.Notification();
                notification.setRecipientId(sc.getStudentId());
                notification.setType("ALERT");
                notification.setClassroomId(saved.getClassroomId());
                notification.setMessage("New Announcement in " + className + ": " + saved.getContent());
                notificationRepository.save(notification);
            }
        } catch (Exception e) {
            System.err.println("Failed to create notifications for announcement: " + e.getMessage());
        }

        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteAnnouncement(@PathVariable Long id) {
        return announcementRepository.findById(id)
                .map(announcement -> {
                    announcementRepository.delete(announcement);
                    return ResponseEntity.ok().build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
