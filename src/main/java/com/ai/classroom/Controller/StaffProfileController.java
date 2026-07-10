package com.ai.classroom.Controller;

import java.security.Principal;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import com.ai.classroom.Entity.User;
import com.ai.classroom.Entity.Classroom;
import com.ai.classroom.Repository.UserRepository;
import com.ai.classroom.Repository.ClassroomRepository;
import com.ai.classroom.Service.ClassroomService;

@RestController
@RequestMapping("/api/staff")
@CrossOrigin(origins = "*")
public class StaffProfileController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ClassroomRepository classroomRepository;

    @Autowired
    private ClassroomService classroomService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    // ✅ Get Staff Profile
    @GetMapping("/me")
    public ResponseEntity<?> getMyProfile(Principal principal) {
        User user = userRepository.findByEmail(principal.getName()).orElse(null);
        if (user == null) return ResponseEntity.badRequest().body("User not found");
        return ResponseEntity.ok(user);
    }

    // ✅ Complete / Update Profile
    @PostMapping("/complete-profile")
    public ResponseEntity<?> completeProfile(@RequestBody Map<String, String> updates, Principal principal) {
        User user = userRepository.findByEmail(principal.getName()).orElse(null);
        if (user != null) {
            if (updates.containsKey("name")) user.setName(updates.get("name"));
            if (updates.containsKey("batch")) user.setBatch(updates.get("batch"));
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
            return ResponseEntity.ok("Email updated successfully");
        }
        return ResponseEntity.badRequest().body("User not found");
    }

    // ✅ Delete Account (Cascade deletes classrooms first)
    @DeleteMapping("/delete-account")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> deleteAccount(Principal principal) {
        User user = userRepository.findByEmail(principal.getName()).orElse(null);
        if (user != null) {
            // Find all classrooms owned by this staff and delete them
            List<Classroom> classrooms = classroomRepository.findByStaffId(user.getId());
            for (Classroom c : classrooms) {
                try {
                    classroomService.deleteClassroom(c.getId(), user.getId());
                } catch (Exception e) {
                    // Ignore deletion failures for individual classrooms to ensure overall account deletion completes
                }
            }
            // Delete user
            userRepository.delete(user);
            return ResponseEntity.ok("Account deleted successfully");
        }
        return ResponseEntity.badRequest().body("User not found");
    }
}
