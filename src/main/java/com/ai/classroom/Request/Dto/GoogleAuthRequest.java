package com.ai.classroom.Request.Dto;

public class GoogleAuthRequest {
    private String token;
    private String role; // Optional: used for first-time registration

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }
}
