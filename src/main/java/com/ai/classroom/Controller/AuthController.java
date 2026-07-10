package com.ai.classroom.Controller;

import java.util.Collections;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import com.ai.classroom.Entity.User;
import com.ai.classroom.Repository.UserRepository;
import com.ai.classroom.Request.Dto.AuthRequest;
import com.ai.classroom.Request.Dto.GoogleAuthRequest;
import com.ai.classroom.Security.JwtUtil;
import com.ai.classroom.enums.Role;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    @Value("${google.client.id}")
    private String googleClientId;

    public AuthController(UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    // ✅ Register Student
    @PostMapping("/register/student")
    public ResponseEntity<?> registerStudent(@RequestBody AuthRequest request) {

        if (userRepository.existsByEmail(request.getEmail())) {
            return ResponseEntity.badRequest()
                    .body("Email already registered");
        }

        User user = new User();
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.ROLE_STUDENT.name()); // ✅ FIX
        user.setEnabled(true); // ✅ FIX
        user.setName(request.getName());
        user.setBatch(request.getBatch());
        user.setYear(request.getYear());
        user.setProfileCompleted(true); // Standard registration sets profile as completed

        userRepository.save(user);
        return ResponseEntity.ok("Student registered successfully");
    }

    // ✅ Register Staff
    @PostMapping("/register/staff")
    public ResponseEntity<?> registerStaff(@RequestBody AuthRequest request) {

        if (userRepository.existsByEmail(request.getEmail())) {
            return ResponseEntity.badRequest()
                    .body("Email already registered");
        }

        User user = new User();
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.ROLE_STAFF.name()); // ✅ FIX
        user.setEnabled(true); // ✅ FIX
        user.setName(request.getName());
        user.setProfileCompleted(true);

        userRepository.save(user);
        return ResponseEntity.ok("Staff registered successfully");
    }

    // ✅ Login
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody AuthRequest request) {

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!passwordEncoder.matches(
                request.getPassword(),
                user.getPassword())) {
            return ResponseEntity.status(401)
                    .body("Invalid credentials");
        }

        String token = jwtUtil.generateToken(
                user.getEmail(),
                Role.valueOf(user.getRole())); // 🔐 role into JWT

        return ResponseEntity.ok(
                Map.of(
                        "token", token,
                        "role", user.getRole()));
    }

    // ✅ Google Login
    @PostMapping("/google")
    public ResponseEntity<?> googleLogin(@RequestBody GoogleAuthRequest request) {
        try {
            GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier.Builder(new NetHttpTransport(),
                    new GsonFactory())
                    .setAudience(Collections.singletonList(googleClientId))
                    .build();

            GoogleIdToken idToken = verifier.verify(request.getToken());
            if (idToken == null) {
                return ResponseEntity.status(401).body("Invalid Google Token");
            }

            GoogleIdToken.Payload payload = idToken.getPayload();
            String email = payload.getEmail();
            String name = (String) payload.get("name");
            String picture = (String) payload.get("picture");

            User user = userRepository.findByEmail(email).orElseGet(() -> {
                // If user doesn't exist, create a new one
                // Ensure a role is provided for new users
                if (request.getRole() == null) {
                    throw new RuntimeException("NEW_USER_ROLE_REQUIRED");
                }
                User newUser = new User();
                newUser.setEmail(email);
                newUser.setName(name);
                newUser.setProfilePicture(picture);
                newUser.setProfileCompleted(false);
                newUser.setPassword(passwordEncoder.encode("OAUTH_USER_" + java.util.UUID.randomUUID()));
                newUser.setRole(request.getRole());
                newUser.setEnabled(true);
                return userRepository.save(newUser);
            });

            // Update picture natively for existing Google users logging in again
            if (user.getProfilePicture() == null && picture != null) {
                user.setProfilePicture(picture);
                if (user.getName() == null && name != null) {
                    user.setName(name);
                }
                userRepository.save(user);
            }

            String token = jwtUtil.generateToken(
                    user.getEmail(),
                    Role.valueOf(user.getRole()));

            return ResponseEntity.ok(
                    Map.of(
                            "token", token,
                            "role", user.getRole()));
        } catch (Exception e) {
            if ("NEW_USER_ROLE_REQUIRED".equals(e.getMessage())) {
                return ResponseEntity.status(403).body("Role selection required for first-time Google login");
            }
            return ResponseEntity.status(500).body("Error during Google authentication: " + e.getMessage());
        }
    }
}
