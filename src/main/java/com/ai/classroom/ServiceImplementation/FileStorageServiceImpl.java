package com.ai.classroom.ServiceImplementation;

import com.ai.classroom.Service.FileStorageService;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Service
public class FileStorageServiceImpl implements FileStorageService {

    private final Path fileStorageLocation;
    private final com.ai.classroom.Service.AiService aiService;

    public FileStorageServiceImpl(com.ai.classroom.Service.AiService aiService) {
        this.aiService = aiService;
        this.fileStorageLocation = Paths.get("uploads").toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.fileStorageLocation);
        } catch (Exception ex) {
            throw new RuntimeException("Could not create the directory where the uploaded files will be stored.", ex);
        }
    }

    private boolean isImageFile(String fileName) {
        String lower = fileName.toLowerCase();
        return lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg") || 
               lower.endsWith(".webp") || lower.endsWith(".gif") || lower.endsWith(".bmp");
    }

    private String getMimeType(String fileName) {
        String lower = fileName.toLowerCase();
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".gif")) return "image/gif";
        if (lower.endsWith(".bmp")) return "image/bmp";
        return "image/jpeg"; // default for jpg/jpeg
    }

    @Override
    public String storeFile(MultipartFile file) throws IOException {
        // Normalize file name
        String originalFileName = file.getOriginalFilename();
        String fileExtension = "";
        if (originalFileName != null && originalFileName.contains(".")) {
            fileExtension = originalFileName.substring(originalFileName.lastIndexOf("."));
        }

        // Generate unique file name
        String fileName = UUID.randomUUID().toString() + fileExtension;

        // Copy file to the target location (Replacing existing file with the same name)
        Path targetLocation = this.fileStorageLocation.resolve(fileName);
        Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

        return fileName;
    }

    @Override
    public String readFileContent(String fileName) throws IOException {
        Path filePath = this.fileStorageLocation.resolve(fileName).normalize();

        if (fileName.toLowerCase().endsWith(".pdf")) {
            try (org.apache.pdfbox.pdmodel.PDDocument document = org.apache.pdfbox.pdmodel.PDDocument
                    .load(filePath.toFile())) {
                org.apache.pdfbox.text.PDFTextStripper stripper = new org.apache.pdfbox.text.PDFTextStripper();
                return stripper.getText(document);
            }
        } else if (isImageFile(fileName)) {
            // Check if there is a cached OCR file
            Path ocrPath = this.fileStorageLocation.resolve(fileName + ".ocr.txt").normalize();
            if (Files.exists(ocrPath)) {
                return Files.readString(ocrPath);
            }
            
            // Read image bytes and perform OCR
            byte[] imageBytes = Files.readAllBytes(filePath);
            String mimeType = getMimeType(fileName);
            String textContent = aiService.extractTextFromImage(imageBytes, mimeType);
            
            // Write to cached OCR file
            Files.writeString(ocrPath, textContent);
            return textContent;
        } else {
            // Default to text reading
            return Files.readString(filePath);
        }
    }

    @Override
    public java.util.List<String> loadAllFiles() throws IOException {
        try (java.util.stream.Stream<Path> stream = Files.walk(this.fileStorageLocation, 1)) {
            return stream
                    .filter(file -> !Files.isDirectory(file))
                    .map(Path::getFileName)
                    .map(Path::toString)
                    .filter(name -> !name.endsWith(".ocr.txt"))
                    .collect(java.util.stream.Collectors.toList());
        }
    }

    @Override
    public Resource loadFileAsResource(String fileName) throws IOException {
        try {
            Path filePath = this.fileStorageLocation.resolve(fileName).normalize();
            Resource resource = new UrlResource(filePath.toUri());
            if (resource.exists()) {
                return resource;
            } else {
                throw new FileNotFoundException("File not found " + fileName);
            }
        } catch (MalformedURLException ex) {
            throw new FileNotFoundException("File not found " + fileName);
        }
    }

    @Override
    public void deleteFile(String fileName) throws IOException {
        Path filePath = this.fileStorageLocation.resolve(fileName).normalize();
        Files.deleteIfExists(filePath);
        if (isImageFile(fileName)) {
            Path ocrPath = this.fileStorageLocation.resolve(fileName + ".ocr.txt").normalize();
            Files.deleteIfExists(ocrPath);
        }
    }
}
