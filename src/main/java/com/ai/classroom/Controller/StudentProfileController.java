package com.ai.classroom.Controller;

import java.security.Principal;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import com.ai.classroom.Entity.User;
import com.ai.classroom.Repository.UserRepository;
import com.ai.classroom.Repository.ExamAttemptRepository;

@RestController
@RequestMapping("/api/student")
@CrossOrigin(origins = "*")
public class StudentProfileController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;
    
    @Autowired
    private ExamAttemptRepository attemptRepository;

    // ✅ Get Student Profile
    @GetMapping("/me")
    public ResponseEntity<?> getMyProfile(Principal principal) {
        User user = userRepository.findByEmail(principal.getName()).orElse(null);
        if (user == null) return ResponseEntity.badRequest().body("User not found");
        return ResponseEntity.ok(user);
    }

    // ✅ Complete Profile
    @PostMapping("/complete-profile")
    public ResponseEntity<?> completeProfile(@RequestBody Map<String, String> updates, Principal principal) {
        User user = userRepository.findByEmail(principal.getName()).orElse(null);
        if (user != null) {
            if (updates.containsKey("name")) user.setName(updates.get("name"));
            if (updates.containsKey("batch")) user.setBatch(updates.get("batch"));
            if (updates.containsKey("year")) user.setYear(updates.get("year"));
            if (updates.containsKey("profilePicture")) user.setProfilePicture(updates.get("profilePicture"));
            user.setProfileCompleted(true);
            userRepository.save(user);
            return ResponseEntity.ok(user);
        }
        return ResponseEntity.badRequest().body("User not found");
    }

    // ✅ Change Password
    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(@RequestBody Map<String, String> request, Principal principal) {
        User user = userRepository.findByEmail(principal.getName()).orElse(null);
        if (user != null) {
            String newPassword = request.get("newPassword");
            user.setPassword(passwordEncoder.encode(newPassword));
            userRepository.save(user);
            return ResponseEntity.ok("Password updated successfully");
        }
        return ResponseEntity.badRequest().body("User not found");
    }

    // ✅ Change Email
    @PostMapping("/change-email")
    public ResponseEntity<?> changeEmail(@RequestBody Map<String, String> request, Principal principal) {
        User user = userRepository.findByEmail(principal.getName()).orElse(null);
        if (user != null) {
            String newEmail = request.get("newEmail");
            // Check if email already exists
            if (userRepository.findByEmail(newEmail).isPresent()) {
                return ResponseEntity.badRequest().body("Email is already in use.");
            }
            user.setEmail(newEmail);
            userRepository.save(user);
            // Note: In a real system, changing email invalidates the current JWT token since it's based on email.
            // The frontend should log the user out and force a re-login.
            return ResponseEntity.ok("Email updated successfully");
        }
        return ResponseEntity.badRequest().body("User not found");
    }

    // ✅ Delete Account
    @DeleteMapping("/delete-account")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> deleteAccount(Principal principal) {
        User user = userRepository.findByEmail(principal.getName()).orElse(null);
        if (user != null) {
            // Delete associated attempts first
            attemptRepository.deleteByStudentEmail(user.getEmail());
            // Then delete user
            userRepository.delete(user);
            return ResponseEntity.ok("Account deleted successfully");
        }
        return ResponseEntity.badRequest().body("User not found");
    }
}
