package com.ai.classroom.Controller;

import com.ai.classroom.Dto.ExamSubmissionRequest;
import com.ai.classroom.Dto.QuestionResponse;
import com.ai.classroom.Entity.Exam;
import com.ai.classroom.Entity.ExamAttempt;
import com.ai.classroom.Entity.Question;
import com.ai.classroom.Repository.ExamAttemptRepository;
import com.ai.classroom.Repository.ExamRepository;
import com.ai.classroom.Repository.QuestionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/student/exam")
@CrossOrigin(origins = "*")
public class StudentExamController {

    @Autowired
    private ExamRepository examRepository;

    @Autowired
    private QuestionRepository questionRepository;

    @Autowired
    private ExamAttemptRepository attemptRepository;

    @Autowired
    private com.ai.classroom.Repository.UserRepository userRepository;

    @Autowired
    private com.ai.classroom.Service.AiService aiService;

    @Autowired
    private com.ai.classroom.Repository.NotificationRepository notificationRepository;

    @Autowired
    private com.ai.classroom.Repository.ClassroomRepository classroomRepository;

    // ✅ Get Performance Analysis
    @GetMapping("/performance-analysis")
    public ResponseEntity<?> getPerformanceAnalysis(Principal principal) {
        try {
            List<ExamAttempt> attempts = attemptRepository.findAll().stream()
                    .filter(a -> a.getStudentEmail().equals(principal.getName()))
                    .collect(Collectors.toList());

            if (attempts.isEmpty()) {
                return ResponseEntity.ok(Map.of(
                        "strengths", List.of("Start taking exams!"),
                        "weaknesses", List.of("No data yet"),
                        "encouragement", "Ready to start your learning journey?"));
            }

            // Prepare summary for AI
            StringBuilder summary = new StringBuilder("Exam History:\n");
            for (ExamAttempt a : attempts) {
                Exam exam = examRepository.findById(a.getExamId()).orElse(null);
                String title = exam != null ? exam.getTitle() : "Unknown Exam";
                summary.append("- Topic: ").append(title)
                        .append(", Score: ").append(a.getScore())
                        .append("/").append(a.getTotalQuestions())
                        .append("\n");
            }

            String analysisJson = aiService.analyzePerformance(summary.toString());
            return ResponseEntity.ok(analysisJson);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Failed to analyze performance: " + e.getMessage());
        }
    }

    // ✅ Get My Attempts
    @GetMapping("/my-attempts")
    public ResponseEntity<List<ExamAttempt>> getMyAttempts(Principal principal) {
        List<ExamAttempt> attempts = attemptRepository.findAll().stream()
                .filter(a -> a.getStudentEmail().equals(principal.getName()))
                .collect(Collectors.toList());
        return ResponseEntity.ok(attempts);
    }

    // ✅ Get Exams for a Classroom
    @GetMapping("/classroom/{classroomId}")
    public List<Exam> getExamsByClassroom(@PathVariable Long classroomId) {
        return examRepository.findByClassroomId(classroomId).stream()
                .filter(e -> "PUBLISHED".equals(e.getStatus()))
                .collect(java.util.stream.Collectors.toList());
    }

    // ✅ Get Questions for an Exam (Safely, hiding correct answers)
    @GetMapping("/{examId}/questions")
    public ResponseEntity<?> getExamQuestions(@PathVariable Long examId) {
        Exam exam = examRepository.findById(examId).orElse(null);
        if (exam == null || !"PUBLISHED".equals(exam.getStatus())) {
            return ResponseEntity.status(403).body("Exam not available.");
        }
        if (exam.getScheduledAt() != null && exam.getScheduledAt().isAfter(java.time.LocalDateTime.now())) {
            return ResponseEntity.status(403).body("This exam is scheduled for " + exam.getScheduledAt());
        }

        List<Question> questions = questionRepository.findAll().stream()
                .filter(q -> q.getExamId().equals(examId))
                .collect(Collectors.toList());

        List<QuestionResponse> response = questions.stream().map(q -> {
            QuestionResponse qr = new QuestionResponse();
            qr.setQuestion(q.getQuestion());
            List<String> options = new ArrayList<>();
            if (q.getA() != null)
                options.add(q.getA());
            if (q.getB() != null)
                options.add(q.getB());
            if (q.getC() != null)
                options.add(q.getC());
            if (q.getD() != null)
                options.add(q.getD());
            qr.setOptions(options);
            return qr;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(response);
    }

    // ✅ Submit Exam Attempt
    @PostMapping("/submit")
    public ResponseEntity<?> submitExam(@RequestBody ExamSubmissionRequest request, Principal principal) {
        System.out.println("Submitting exam ID: " + request.getExamId() + " for user: " + principal.getName());
        try {
            List<Question> allQuestions = questionRepository.findAll();
            List<Question> realQuestions = allQuestions.stream()
                    .filter(q -> q.getExamId() != null && q.getExamId().equals(request.getExamId()))
                    .collect(Collectors.toList());

            System.out.println("Found Questions: " + realQuestions.size());

            int score = 0;
            Map<String, String> answersMap = request.getAnswers().stream()
                    .filter(a -> a.getQuestion() != null && a.getSelectedOption() != null)
                    .collect(Collectors.toMap(
                            ExamSubmissionRequest.AnswerDto::getQuestion,
                            ExamSubmissionRequest.AnswerDto::getSelectedOption,
                            (a, b) -> a));

            List<Map<String, Object>> analysis = new ArrayList<>();
            for (Question q : realQuestions) {
                String studentAnswer = answersMap.get(q.getQuestion());
                boolean isCorrect = studentAnswer != null && studentAnswer.equals(q.getCorrect());
                if (isCorrect) {
                    score++;
                }

                java.util.Map<String, Object> questionAnalysis = new java.util.HashMap<>();
                questionAnalysis.put("question", q.getQuestion() == null ? "" : q.getQuestion());
                questionAnalysis.put("studentAnswer", studentAnswer == null ? "" : studentAnswer);
                questionAnalysis.put("correctAnswer", q.getCorrect() == null ? "" : q.getCorrect());
                questionAnalysis.put("isCorrect", isCorrect);
                analysis.add(questionAnalysis);
            }

            System.out.println("Calculated Score: " + score);

            ExamAttempt attempt = new ExamAttempt();
            attempt.setExamId(request.getExamId());
            attempt.setStudentEmail(principal.getName());
            
            com.ai.classroom.Entity.User user = userRepository.findByEmail(principal.getName()).orElse(null);
            if (user != null) {
                attempt.setStudentId(user.getId());
                if (user.getName() != null && !user.getName().isEmpty()) {
                    attempt.setStudentName(user.getName());
                }
            }

            attempt.setScore(score);
            attempt.setTotalQuestions(realQuestions.size());
            attempt.setCompleted(true);

            attemptRepository.save(attempt);
            System.out.println("Attempt saved successfully");

            // 🚀 Gamification Update
            int xpEarned = 0;
            java.util.List<String> newBadges = new java.util.ArrayList<>();
            if (user != null) {
                // Calculate XP: 50 base + 20 per correct answer
                xpEarned = 50 + (score * 20);
                
                // Perfect score bonus: +100 XP
                boolean isPerfect = realQuestions.size() > 0 && score == realQuestions.size();
                if (isPerfect) {
                    xpEarned += 100;
                }
                
                int oldXp = user.getXp() != null ? user.getXp() : 0;
                int newXp = oldXp + xpEarned;
                user.setXp(newXp);
                
                // Badges logic
                String currentBadges = user.getBadges() != null ? user.getBadges() : "";
                java.util.List<String> badgeList = new java.util.ArrayList<>(java.util.Arrays.asList(currentBadges.split(",")));
                badgeList.removeIf(String::isEmpty);
                
                // Badge: FIRST_ATTEMPT
                if (!badgeList.contains("FIRST_ATTEMPT")) {
                    badgeList.add("FIRST_ATTEMPT");
                    newBadges.add("FIRST_ATTEMPT");
                }
                
                // Badge: PERFECT_SCORE
                if (isPerfect && !badgeList.contains("PERFECT_SCORE")) {
                    badgeList.add("PERFECT_SCORE");
                    newBadges.add("PERFECT_SCORE");
                }
                
                // Badge: ELITE_SCHOLAR (>= 1000 XP)
                if (newXp >= 1000 && !badgeList.contains("ELITE_SCHOLAR")) {
                    badgeList.add("ELITE_SCHOLAR");
                    newBadges.add("ELITE_SCHOLAR");
                }
                
                // Update streak (simple increment for now when they submit an exam)
                int oldStreak = user.getStreak() != null ? user.getStreak() : 0;
                user.setStreak(oldStreak + 1);
                
                user.setBadges(String.join(",", badgeList));
                userRepository.save(user);
            }

            // 🚀 Create Notification for Staff
            try {
                com.ai.classroom.Entity.Exam exam = examRepository.findById(request.getExamId()).orElse(null);
                if (exam != null) {
                    com.ai.classroom.Entity.Classroom classroom = classroomRepository.findById(exam.getClassroomId()).orElse(null);
                    if (classroom != null) {
                        com.ai.classroom.Entity.Notification notification = new com.ai.classroom.Entity.Notification();
                        notification.setRecipientId(classroom.getStaffId());
                        notification.setType("SUBMISSION");
                        notification.setClassroomId(classroom.getId());
                        notification.setExamId(exam.getId());
                        notification.setStudentName(attempt.getStudentName() != null ? attempt.getStudentName() : principal.getName());
                        notification.setMessage(notification.getStudentName() + " submitted " + exam.getTitle());
                        notificationRepository.save(notification);
                    }
                }
            } catch (Exception e) {
                System.err.println("Failed to create notification: " + e.getMessage());
            }

            Exam exam = examRepository.findById(request.getExamId()).orElse(null);

            java.util.Map<String, Object> response = new java.util.HashMap<>();
            response.put("score", score);
            response.put("total", realQuestions.size());
            response.put("results", analysis);
            response.put("fileName", (exam != null && exam.getFileName() != null) ? exam.getFileName() : "");
            response.put("message", "Exam submitted successfully");
            
            // Gamification payload
            response.put("xpEarned", xpEarned);
            response.put("newXp", user != null ? user.getXp() : 0);
            response.put("streak", user != null ? user.getStreak() : 1);
            response.put("newBadgesUnlocked", newBadges);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().body("Error submitting exam: " + e.getMessage());
        }
    }
}
