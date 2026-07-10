package com.ai.classroom.Controller;

import com.ai.classroom.Service.AiService;
import com.ai.classroom.Service.FileStorageService;
import com.ai.classroom.Dto.ChatRequest;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping("/api/materials")
public class MaterialController {

    private final FileStorageService fileStorageService;
    private final AiService aiService;
    private final com.ai.classroom.Repository.NotesRepository notesRepository;

    public MaterialController(FileStorageService fileStorageService, AiService aiService, com.ai.classroom.Repository.NotesRepository notesRepository) {
        this.fileStorageService = fileStorageService;
        this.aiService = aiService;
        this.notesRepository = notesRepository;
    }

    @PostMapping("/upload")
    public ResponseEntity<?> uploadMaterial(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "classroomId", required = false) Long classroomId) {
        try {
            String fileName = fileStorageService.storeFile(file);
            if (classroomId != null) {
                com.ai.classroom.Entity.Notes note = new com.ai.classroom.Entity.Notes();
                note.setClassroomId(classroomId);
                note.setTitle(file.getOriginalFilename());
                note.setFileUrl(fileName);
                notesRepository.save(note);
            }
            return ResponseEntity.ok(Map.of(
                    "message", "File uploaded successfully",
                    "fileName", fileName));
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body("Could not upload file: " + e.getMessage());
        }
    }

    @PostMapping("/generate-questions/{fileName:.+}")
    public ResponseEntity<?> generateQuestions(
            @PathVariable String fileName,
            @RequestParam(defaultValue = "5") int limit) {
        try {
            String content = fileStorageService.readFileContent(fileName);
            String questionsJson = aiService.generateQuestions(content, limit);
            return ResponseEntity.ok(questionsJson);
        } catch (IOException e) {
            return ResponseEntity.notFound().build();
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/preview/{fileName:.+}")
    public ResponseEntity<?> previewFile(@PathVariable String fileName) {
        try {
            String content = fileStorageService.readFileContent(fileName);
            String preview = content.length() > 1000 ? content.substring(0, 1000) + "..." : content;
            return ResponseEntity.ok(Map.of("preview", preview));
        } catch (IOException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/summarize/{fileName:.+}")
    public ResponseEntity<?> summarizeFile(@PathVariable String fileName) {
        try {
            String content = fileStorageService.readFileContent(fileName);
            String summary = aiService.summarizeContent(content);
            return ResponseEntity.ok(Map.of("summary", summary));
        } catch (IOException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping("/chat/{fileName:.+}")
    public ResponseEntity<?> chatWithMaterial(
            @PathVariable String fileName,
            @RequestBody ChatRequest request) {
        try {
            String content = fileStorageService.readFileContent(fileName);
            String response = aiService.chatWithMaterial(content, request.getMessage(), request.getHistory());
            return ResponseEntity.ok(Map.of("response", response));
        } catch (IOException e) {
            return ResponseEntity.notFound().build();
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/files")
    public ResponseEntity<java.util.List<String>> getAllFiles() {
        try {
            return ResponseEntity.ok(fileStorageService.loadAllFiles());
        } catch (IOException e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/{fileName:.+}")
    public ResponseEntity<Resource> getFile(@PathVariable String fileName) {
        try {
            Resource resource = fileStorageService.loadFileAsResource(fileName);
            String contentType = "application/octet-stream";
            String lowerName = fileName.toLowerCase();
            if (lowerName.endsWith(".pdf")) {
                contentType = "application/pdf";
            } else if (lowerName.endsWith(".png")) {
                contentType = "image/png";
            } else if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) {
                contentType = "image/jpeg";
            } else if (lowerName.endsWith(".webp")) {
                contentType = "image/webp";
            } else if (lowerName.endsWith(".gif")) {
                contentType = "image/gif";
            } else if (lowerName.endsWith(".bmp")) {
                contentType = "image/bmp";
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                    .body(resource);
        } catch (IOException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/files/{fileName:.+}")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> deleteFile(@PathVariable String fileName) {
        try {
            notesRepository.deleteByFileUrl(fileName);
            fileStorageService.deleteFile(fileName);
            return ResponseEntity.ok().build();
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body("Could not delete file: " + e.getMessage());
        }
    }

    @GetMapping("/classroom/{classroomId}")
    public ResponseEntity<java.util.List<com.ai.classroom.Entity.Notes>> getNotesByClassroom(@PathVariable Long classroomId) {
        return ResponseEntity.ok(notesRepository.findByClassroomId(classroomId));
    }
}
