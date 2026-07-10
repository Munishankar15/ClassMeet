package com.ai.classroom.Controller;

import com.ai.classroom.Entity.Notification;
import com.ai.classroom.Repository.NotificationRepository;
import com.ai.classroom.Repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "*")
public class NotificationController {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private UserRepository userRepository;

    @GetMapping
    public ResponseEntity<List<Notification>> getMyNotifications(Principal principal) {
        return userRepository.findByEmail(principal.getName())
                .map(user -> ResponseEntity.ok(notificationRepository.findByRecipientIdOrderByCreatedAtDesc(user.getId())))
                .orElse(ResponseEntity.status(401).build());
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<?> markAsRead(@PathVariable Long id) {
        return notificationRepository.findById(id)
                .map(n -> {
                    n.setRead(true);
                    notificationRepository.save(n);
                    return ResponseEntity.ok().build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
