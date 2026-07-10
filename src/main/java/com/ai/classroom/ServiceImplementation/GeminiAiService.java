package com.ai.classroom.ServiceImplementation;

import com.ai.classroom.Service.AiService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Service
public class GeminiAiService implements AiService {

    @Value("${gemini.api.key}")
    private String apiKey;

    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    public GeminiAiService() {
        this.restClient = RestClient.create();
        this.objectMapper = new ObjectMapper();
    }

    private String callAi(String prompt, int maxTokens) {
        if (apiKey == null || apiKey.trim().isEmpty() || "YOUR_GEMINI_API_KEY_HERE".equals(apiKey)) {
            throw new RuntimeException("Invalid API Key: Please configure gemini.api.key in application.properties");
        }

        boolean isOpenRouter = apiKey.startsWith("sk-or-");
        String url;
        Object requestBody;

        if (isOpenRouter) {
            url = "https://openrouter.ai/api/v1/chat/completions";
            requestBody = Map.of(
                    "model", "google/gemini-2.5-flash",
                    "max_tokens", maxTokens,
                    "messages", List.of(
                            Map.of("role", "user", "content", prompt)));
        } else {
            url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key="
                    + apiKey;
            requestBody = Map.of(
                    "contents", List.of(
                            Map.of("parts", List.of(
                                    Map.of("text", prompt)))),
                    "generationConfig", Map.of(
                            "maxOutputTokens", maxTokens));
        }

        int retryCount = 0;
        while (retryCount <= 3) {
            try {
                RestClient.RequestBodySpec requestSpec = restClient.post()
                        .uri(url)
                        .body(requestBody);

                if (isOpenRouter) {
                    requestSpec.header("Authorization", "Bearer " + apiKey)
                            .header("HTTP-Referer", "http://localhost:8080")
                            .header("X-Title", "AI Classroom Exam System");
                }

                String response = requestSpec.retrieve()
                        .body(String.class);

                return extractTextFromResponse(response, isOpenRouter);
            } catch (Exception e) {
                if (e.getMessage() != null && e.getMessage().contains("429")) {
                    if (retryCount == 3)
                        throw e;
                    long waitTime = (long) Math.pow(2, retryCount) * 1000;
                    try {
                        Thread.sleep(waitTime);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        return "";
                    }
                    retryCount++;
                } else {
                    throw e;
                }
            }
        }
        return "";
    }

    @Override
    public String generateQuestions(String content, int limit) {
        String prompt = "Generate " + limit + " Multiple Choice Questions (MCQs) based on the following text. " +
                "Format the output as valid JSON array of objects with fields: 'question', 'options' (array of strings), 'correctAnswer' (string). "
                +
                "Do not include markdown formatting like ```json. \n\n" + content;

        try {
            return callAi(prompt, limit * 300 + 500);
        } catch (Exception e) {
            return "[{\"question\": \"Error: " + e.getMessage().replace("\"", "'")
                    + "\", \"options\": [], \"correctAnswer\": \"\"}]";
        }
    }

    @Override
    public String generateFlashcards(String content) {
        String prompt = "Generate 10 educational flashcards based on the following text. " +
                "Format the output as a valid JSON array of objects with fields: 'front' (the question/term) and 'back' (the answer/explanation). "
                + "Do not include markdown formatting like ```json. \n\n" + content;
        try {
            return callAi(prompt, 1500);
        } catch (Exception e) {
            return "[{\"front\": \"Error\", \"back\": \"" + e.getMessage().replace("\"", "'") + "\"}]";
        }
    }

    @Override
    public String explainAnswer(String question, String correctAnswer, String context) {
        String prompt = "You are a helpful teaching assistant. Explain clearly and concisely why '" + correctAnswer +
                "' is the correct answer to the question: '" + question + "'. Keep it under 100 words.";

        if (context != null && !context.isEmpty()) {
            prompt += "\nUse the following context from the study materials for reference.\nContext: " + context;
        }

        return callGemini(prompt, 300);
    }

    @Override
    public String analyzePerformance(String performanceData) {
        String prompt = "You are an expert academic advisor. Analyze the following student exam history: "
                + performanceData +
                "\nIdentify the top 3 strengths (topics they excel at based on exam titles) and top 3 weaknesses (topics that need work). "
                +
                "\nProvide a short, motivating encouragement (15 words max). " +
                "\nFormat strictly as JSON with keys: 'strengths' (array), 'weaknesses' (array), 'encouragement' (string).";
        return callGemini(prompt, 500);
    }

    private String callGemini(String prompt, int maxTokens) {
        try {
            return callAi(prompt, maxTokens);
        } catch (Exception e) {
            return "Error generating explanation: " + e.getMessage();
        }
    }

    @Override
    public String summarizeContent(String content) {
        String prompt = "You are an expert academic summarizer. Summarize the following study material into exactly 5 informative bullet points. "
                +
                "Keep it professional and concise. \n\n" + content;
        return callGemini(prompt, 500);
    }

    @Override
    public String chatWithMaterial(String content, String message, List<Map<String, String>> history) {
        StringBuilder prompt = new StringBuilder();
        prompt.append("You are an expert AI Study Buddy and teaching assistant.\n")
                .append("Here is the content of the study material context the student is studying:\n")
                .append("----------------\n")
                .append(content).append("\n")
                .append("----------------\n\n")
                .append("Answer the student's question accurately and concisely using the study material context. ")
                .append("If the answer is not in the material, you can use your general knowledge to answer, but let the student know.\n\n");

        if (history != null && !history.isEmpty()) {
            prompt.append("Conversation history:\n");
            for (Map<String, String> msg : history) {
                String role = msg.get("role");
                String text = msg.get("content");
                if ("user".equalsIgnoreCase(role)) {
                    prompt.append("Student: ");
                } else {
                    prompt.append("AI: ");
                }
                prompt.append(text).append("\n");
            }
            prompt.append("\n");
        }

        prompt.append("Student: ").append(message).append("\n")
                .append("AI:");

        return callGemini(prompt.toString(), 800);
    }

    private String extractTextFromResponse(String jsonResponse, boolean isOpenRouter) {
        try {
            JsonNode root = objectMapper.readTree(jsonResponse);
            String text;
            if (isOpenRouter) {
                JsonNode contentNode = root.path("choices")
                        .get(0)
                        .path("message")
                        .path("content");
                text = contentNode.isMissingNode() ? "" : contentNode.asText();
            } else {
                JsonNode contentNode = root.path("candidates")
                        .get(0)
                        .path("content")
                        .path("parts")
                        .get(0)
                        .path("text");
                text = contentNode.isMissingNode() ? "" : contentNode.asText();
            }

            // Clean up any potential markdown code blocks if the model ignores the
            // instruction
            text = text.replaceAll("```json", "").replaceAll("```", "").trim();
            return text;
        } catch (Exception e) {
            return "[]";
        }
    }

    @Override
    public String extractTextFromImage(byte[] imageBytes, String mimeType) {
        if (apiKey == null || apiKey.trim().isEmpty() || "YOUR_GEMINI_API_KEY_HERE".equals(apiKey)) {
            throw new RuntimeException("Invalid API Key: Please configure gemini.api.key in application.properties");
        }

        boolean isOpenRouter = apiKey.startsWith("sk-or-");
        String url;
        Object requestBody;
        String base64Image = java.util.Base64.getEncoder().encodeToString(imageBytes);

        if (isOpenRouter) {
            url = "https://openrouter.ai/api/v1/chat/completions";
            requestBody = Map.of(
                    "model", "google/gemini-2.5-flash",
                    "max_tokens", 3000,
                    "messages", List.of(
                            Map.of(
                                    "role", "user",
                                    "content", List.of(
                                            Map.of("type", "text", "text", "Extract all text from this image as plain text. Do not summarize, just transcribe everything exactly as written. If there is no text, describe the key contents of the image in detail."),
                                            Map.of("type", "image_url", "image_url", Map.of("url", "data:" + mimeType + ";base64," + base64Image))
                                    )
                            )
                    )
            );
        } else {
            url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key="
                    + apiKey;
            requestBody = Map.of(
                    "contents", List.of(
                            Map.of("parts", List.of(
                                    Map.of("text", "Extract all text from this image as plain text. Do not summarize, just transcribe everything exactly as written. If there is no text, describe the key contents of the image in detail."),
                                    Map.of("inlineData", Map.of(
                                            "mimeType", mimeType,
                                            "data", base64Image
                                    ))
                            ))),
                    "generationConfig", Map.of(
                            "maxOutputTokens", 3000)
            );
        }

        try {
            RestClient.RequestBodySpec requestSpec = restClient.post()
                    .uri(url)
                    .body(requestBody);

            if (isOpenRouter) {
                requestSpec.header("Authorization", "Bearer " + apiKey)
                        .header("HTTP-Referer", "http://localhost:8080")
                        .header("X-Title", "AI Classroom Exam System");
            }

            String response = requestSpec.retrieve()
                    .body(String.class);

            return extractTextFromResponse(response, isOpenRouter);
        } catch (Exception e) {
            throw new RuntimeException("Failed to extract text from image: " + e.getMessage(), e);
        }
    }

    @Override
    public String askDoubt(String question, List<Map<String, String>> history) {
        StringBuilder prompt = new StringBuilder();
        prompt.append("You are the official AI assistant and study buddy for ClassMeet, an AI-powered virtual classroom and exam platform.\n")
              .append("Here is key information about this website/project (ClassMeet) to help you answer questions about it:\n")
              .append("- **Purpose**: ClassMeet is a state-of-the-art virtual learning platform that combines live class meets (video conferencing) with AI-powered study and assessment tools.\n")
              .append("- **Key Features**:\n")
              .append("  1. **Live Class Meetings**: Join live video/audio lessons, raise hands, send chat messages, trigger floating emoji reactions, share screens, and access lesson recordings.\n")
              .append("  2. **AI Doubt Solver**: Students can ask questions to you (the AI assistant) at any time to clear their doubts based on general knowledge or specific lesson materials.\n")
              .append("  3. **Automated Attendance**: Tracks student join/leave times and total duration in live classes. Generates beautiful attendance reports for teachers, exportable as PDF/Excel.\n")
              .append("  4. **AI Exam Generator**: Teachers can automatically generate Multiple Choice Question (MCQ) exams from uploaded files or topic descriptions using AI. Students take these exams under a timed interface.\n")
              .append("  5. **Gamification**: Earn XP and maintain daily study streaks by completing exams and attending classes. Climb the classroom Leaderboard and earn digital badges in the Achievement Hub.\n")
              .append("  6. **Resource Sharing**: Upload study notes and PDF documents. Students can view summaries and preview notes directly inside the portal.\n")
              .append("  7. **Multi-Role Experience**: Custom, responsive dashboards for both Students and Staff (Teachers).\n\n")
              .append("If the student asks about ClassMeet, this website, its developers (Munishankar/M.M.Shankar), or how it works, use the details above to explain it warmly, professionally, and enthusiastically.\n")
              .append("For academic, coding, or general learning questions, act as an expert teaching assistant. Answer accurately, clearly, and concisely, using code snippets where relevant.\n\n");
        if (history != null && !history.isEmpty()) {
            prompt.append("Conversation history:\n");
            for (Map<String, String> msg : history) {
                String role = msg.get("role");
                String text = msg.get("content");
                if ("user".equalsIgnoreCase(role)) {
                    prompt.append("Student: ");
                } else {
                    prompt.append("AI: ");
                }
                prompt.append(text).append("\n");
            }
            prompt.append("\n");
        }
        prompt.append("Student: ").append(question).append("\n")
              .append("AI:");
        return callGemini(prompt.toString(), 800);
    }
}

