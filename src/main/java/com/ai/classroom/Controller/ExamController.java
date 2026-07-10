package com.ai.classroom.Controller;

import java.security.Principal;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.ai.classroom.Entity.Exam;
import com.ai.classroom.Entity.ExamAttempt;
import com.ai.classroom.Entity.Question;
import com.ai.classroom.Repository.ExamAttemptRepository;
import com.ai.classroom.Repository.ExamRepository;
import com.ai.classroom.Repository.QuestionRepository;
import com.ai.classroom.Dto.SaveExamRequest;

@RestController
@RequestMapping("/api/exams")
@CrossOrigin(origins = "*")
public class ExamController {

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
    private com.ai.classroom.Service.FileStorageService fileStorageService;

    @Autowired
    private com.ai.classroom.Repository.StudentClassroomRepository studentClassroomRepository;

    @Autowired
    private com.ai.classroom.Repository.NotificationRepository notificationRepository;

    @Autowired
    private com.ai.classroom.Repository.ClassroomRepository classroomRepository;

    @PostMapping("/save")
    public ResponseEntity<?> saveExam(@RequestBody SaveExamRequest request) {
        try {
            Exam exam = new Exam();
            exam.setTitle(request.getTitle());
            exam.setClassroomId(request.getClassroomId());
            exam.setFileName(request.getFileName());
            exam.setTimeLimit(request.getTimeLimit());
            exam.setStatus("PUBLISHED"); // Or DRAFT
            exam.setScheduledAt(request.getScheduledAt());
            Exam savedExam = examRepository.save(exam);

            // 2. Save all Questions
            for (SaveExamRequest.QuestionDto qDto : request.getQuestions()) {
                Question question = new Question();
                question.setExamId(savedExam.getId());
                question.setQuestion(qDto.getQuestion());

                // Map options A, B, C, D
                List<String> options = qDto.getOptions();
                if (options.size() > 0)
                    question.setA(options.get(0));
                if (options.size() > 1)
                    question.setB(options.get(1));
                if (options.size() > 2)
                    question.setC(options.get(2));
                if (options.size() > 3)
                    question.setD(options.get(3));

                question.setCorrect(qDto.getCorrectAnswer());
                questionRepository.save(question);
            }

            // Notify all enrolled students about the new exam
            try {
                com.ai.classroom.Entity.Classroom classroom = classroomRepository.findById(savedExam.getClassroomId()).orElse(null);
                String className = classroom != null ? classroom.getName() : "Classroom";
                
                List<com.ai.classroom.Entity.StudentClassroom> students = studentClassroomRepository.findByClassroomId(savedExam.getClassroomId());
                for (com.ai.classroom.Entity.StudentClassroom sc : students) {
                    com.ai.classroom.Entity.Notification notification = new com.ai.classroom.Entity.Notification();
                    notification.setRecipientId(sc.getStudentId());
                    notification.setType("ALERT");
                    notification.setClassroomId(savedExam.getClassroomId());
                    notification.setExamId(savedExam.getId());
                    notification.setMessage("New Exam published in " + className + ": " + savedExam.getTitle());
                    notificationRepository.save(notification);
                }
            } catch (Exception e) {
                System.err.println("Failed to create notifications for new exam: " + e.getMessage());
            }

            return ResponseEntity.ok(savedExam);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Error saving exam: " + e.getMessage());
        }
    }

    // Generate Exam Questions from Uploaded File
    @PostMapping("/generate")
    public ResponseEntity<String> generateExam(
            @RequestParam String fileName,
            @RequestParam(defaultValue = "5") int limit) {
        try {
            String content = fileStorageService.readFileContent(fileName);
            String questions = aiService.generateQuestions(content, limit);
            return ResponseEntity.ok(questions);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Failed to generate exam: " + e.getMessage());
        }
    }

    // Generate Exam Questions using AI based on Classroom & Exam Info
    @PostMapping("/generate-ai")
    public ResponseEntity<String> generateExamAi(
            @RequestParam(required = false) Long classroomId,
            @RequestParam String examName,
            @RequestParam(required = false) String topic,
            @RequestParam(required = false) String fileName,
            @RequestParam(defaultValue = "5") int limit) {
        try {
            String content = "";
            if (fileName != null && !fileName.trim().isEmpty() && !"null".equals(fileName)) {
                content = fileStorageService.readFileContent(fileName);
            }

            String classroomContext = "";
            if (classroomId != null) {
                com.ai.classroom.Entity.Classroom classroom = classroomRepository.findById(classroomId).orElse(null);
                if (classroom != null) {
                    classroomContext = "Classroom: " + classroom.getName() + " (Subject: " + classroom.getSubject() + "). ";
                }
            }
            
            StringBuilder promptBuilder = new StringBuilder();
            if (!content.isEmpty()) {
                promptBuilder.append("Generate ").append(limit).append(" Multiple Choice Questions (MCQs) for an exam named '")
                    .append(examName).append("' based on the following text content:\n\n")
                    .append(content);
            } else {
                promptBuilder.append("Generate exam questions for the exam named '").append(examName).append("'. ");
                if (!classroomContext.isEmpty()) {
                    promptBuilder.append("Context: ").append(classroomContext);
                }
                if (topic != null && !topic.trim().isEmpty()) {
                    promptBuilder.append("Specific Topic/Theme: ").append(topic).append(". ");
                } else {
                    promptBuilder.append("Generate standard questions relevant to the exam name and subject. ");
                }
            }
            
            String prompt = promptBuilder.toString();
            String questions = aiService.generateQuestions(prompt, limit);
            return ResponseEntity.ok(questions);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Failed to generate exam: " + e.getMessage());
        }
    }



    @PostMapping("/{examId}/complete")
    public ResponseEntity<String> completeExam(
            @PathVariable Long examId,
            Principal principal) {

        String studentEmail = principal.getName();

        ExamAttempt attempt = new ExamAttempt();
        attempt.setExamId(examId);
        attempt.setStudentEmail(studentEmail);
        attempt.setCompleted(true);

        attemptRepository.save(attempt);

        return ResponseEntity.ok("Exam completed successfully");
    }

    // ✅ Get Exams for a Classroom
    @GetMapping("/classroom/{classroomId}")
    public List<Exam> getExamsByClassroom(@PathVariable Long classroomId) {
        return examRepository.findByClassroomId(classroomId);
    }

    // ✅ Generate Flashcards from File
    @PostMapping("/generate-flashcards")
    public ResponseEntity<String> generateFlashcards(@RequestParam String fileName) {
        try {
            String content = fileStorageService.readFileContent(fileName);
            String flashcards = aiService.generateFlashcards(content);
            return ResponseEntity.ok(flashcards);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Failed to generate flashcards: " + e.getMessage());
        }
    }

    // ✅ Explain why an answer is correct
    @PostMapping("/explain")
    public ResponseEntity<String> explainAnswer(
            @RequestParam String question,
            @RequestParam String correctAnswer,
            @RequestParam String fileName) {
        try {
            String context = "";
            if (fileName != null && !fileName.isEmpty() && !fileName.equals("null")) {
                try {
                    context = fileStorageService.readFileContent(fileName);
                } catch (Exception ex) {
                    System.err.println("Could not read context file: " + fileName);
                    // Continue without context
                }
            }
            String explanation = aiService.explainAnswer(question, correctAnswer, context);
            return ResponseEntity.ok(explanation);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Failed to generate explanation: " + e.getMessage());
        }
    }

    // ✅ Get Leaderboard for an Exam
    @GetMapping("/{examId}/leaderboard")
    public List<ExamAttempt> getLeaderboard(@PathVariable Long examId) {
        List<ExamAttempt> attempts = attemptRepository.findByExamIdOrderByScoreDesc(examId);
        for(ExamAttempt a : attempts) {
            if(a.getStudentName() == null || a.getStudentName().isEmpty()) {
                userRepository.findByEmail(a.getStudentEmail()).ifPresent(u -> {
                    if(u.getName() != null && !u.getName().isEmpty()) {
                        a.setStudentName(u.getName());
                        attemptRepository.save(a); // permanently fix it
                    }
                });
            }
        }
        return attempts;
    }

    // ✅ NEW: Delete Exam
    @DeleteMapping("/{examId}")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> deleteExam(@PathVariable Long examId) {
        try {
            questionRepository.deleteByExamId(examId);
            attemptRepository.deleteByExamId(examId);
            examRepository.deleteById(examId);
            return ResponseEntity.ok("Exam deleted successfully");
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Error deleting exam: " + e.getMessage());
        }
    }

    // ✅ UPDATE: Edit Exam
    @PutMapping("/{examId}")
    public ResponseEntity<?> updateExam(@PathVariable Long examId, @RequestBody Exam examDetails) {
        return examRepository.findById(examId).map(exam -> {
            exam.setTitle(examDetails.getTitle());
            exam.setStatus(examDetails.getStatus());
            exam.setTimeLimit(examDetails.getTimeLimit());
            exam.setScheduledAt(examDetails.getScheduledAt());
            return ResponseEntity.ok(examRepository.save(exam));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ✅ UPDATE: Toggle Status
    @PatchMapping("/{examId}/status")
    public ResponseEntity<?> toggleStatus(@PathVariable Long examId) {
        return examRepository.findById(examId).map(exam -> {
            String newStatus = "PUBLISHED".equals(exam.getStatus()) ? "DRAFT" : "PUBLISHED";
            exam.setStatus(newStatus);
            Exam saved = examRepository.save(exam);

            if ("PUBLISHED".equals(newStatus)) {
                try {
                    com.ai.classroom.Entity.Classroom classroom = classroomRepository.findById(saved.getClassroomId()).orElse(null);
                    String className = classroom != null ? classroom.getName() : "Classroom";
                    
                    List<com.ai.classroom.Entity.StudentClassroom> students = studentClassroomRepository.findByClassroomId(saved.getClassroomId());
                    for (com.ai.classroom.Entity.StudentClassroom sc : students) {
                        com.ai.classroom.Entity.Notification notification = new com.ai.classroom.Entity.Notification();
                        notification.setRecipientId(sc.getStudentId());
                        notification.setType("ALERT");
                        notification.setClassroomId(saved.getClassroomId());
                        notification.setExamId(saved.getId());
                        notification.setMessage("New Exam published in " + className + ": " + saved.getTitle());
                        notificationRepository.save(notification);
                    }
                } catch (Exception e) {
                    System.err.println("Failed to create notifications for exam status toggle: " + e.getMessage());
                }
            }
            return ResponseEntity.ok(saved);
        }).orElse(ResponseEntity.notFound().build());
    }

    // ✅ UPDATE: Duplicate Exam
    @PostMapping("/{examId}/duplicate")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> duplicateExam(@PathVariable Long examId) {
        return examRepository.findById(examId).map(original -> {
            // 1. Duplicate Exam Header
            Exam copy = new Exam();
            copy.setTitle(original.getTitle() + " (Copy)");
            copy.setClassroomId(original.getClassroomId());
            copy.setFileName(original.getFileName());
            copy.setTimeLimit(original.getTimeLimit());
            copy.setStatus("DRAFT");
            Exam savedCopy = examRepository.save(copy);

            // 2. Duplicate Questions
            List<Question> originalQuestions = questionRepository.findByExamId(examId);
            for (Question q : originalQuestions) {
                Question qCopy = new Question();
                qCopy.setExamId(savedCopy.getId());
                qCopy.setQuestion(q.getQuestion());
                qCopy.setA(q.getA());
                qCopy.setB(q.getB());
                qCopy.setC(q.getC());
                qCopy.setD(q.getD());
                qCopy.setCorrect(q.getCorrect());
                questionRepository.save(qCopy);
            }

            return ResponseEntity.ok(savedCopy);
        }).orElse(ResponseEntity.notFound().build());
    }

    // General AI Chat Completion
    @PostMapping("/general-chat")
    public ResponseEntity<?> generalChat(@RequestBody java.util.Map<String, Object> body) {
        try {
            String message = (String) body.get("message");
            java.util.List<java.util.Map<String, String>> history = (java.util.List<java.util.Map<String, String>>) body.get("history");
            String response = aiService.askDoubt(message, history);
            return ResponseEntity.ok(java.util.Map.of("response", response));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
