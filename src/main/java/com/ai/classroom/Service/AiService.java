package com.ai.classroom.Service;

import java.util.List;
import java.util.Map;

public interface AiService {
    String generateQuestions(String content, int limit);

    String generateFlashcards(String content);

    String explainAnswer(String question, String correctAnswer, String context);

    String analyzePerformance(String performanceData);

    String summarizeContent(String content);

    String chatWithMaterial(String content, String message, List<Map<String, String>> history);

    String extractTextFromImage(byte[] imageBytes, String mimeType);

    String askDoubt(String question, List<Map<String, String>> history);
}


