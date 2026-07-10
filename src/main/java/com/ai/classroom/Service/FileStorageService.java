package com.ai.classroom.Service;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;

public interface FileStorageService {
    String storeFile(MultipartFile file) throws IOException;

    String readFileContent(String fileName) throws IOException;

    java.util.List<String> loadAllFiles() throws IOException;

    Resource loadFileAsResource(String fileName) throws IOException;

    void deleteFile(String fileName) throws IOException;
}
