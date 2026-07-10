package com.ai.classroom.Controller;

import java.security.Principal;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.ai.classroom.Entity.Classroom;
import com.ai.classroom.Service.ClassroomService;

@RestController
@RequestMapping("/api/student")
public class StudentController {

        @Autowired
        private ClassroomService classroomService;

        // ✅ Get Dashboard (Joined Classrooms)
        @GetMapping("/dashboard")
        public List<Classroom> getMyClassrooms(Principal principal) {
                return classroomService.getStudentClassrooms(principal.getName());
        }

        // ✅ Join Classroom
        @PostMapping("/join/{code}")
        public ResponseEntity<?> joinClassroom(@PathVariable String code, Principal principal) {
                try {
                        classroomService.joinClassroom(principal.getName(), code);
                        return ResponseEntity.ok("Joined successfully");
                } catch (RuntimeException e) {
                        return ResponseEntity.badRequest().body(e.getMessage());
                }
        }

        // ✅ Get Classroom Leaderboard for Student
        @GetMapping("/classrooms/{id}/leaderboard")
        public List<java.util.Map<String, Object>> getClassroomLeaderboard(@PathVariable Long id) {
                return classroomService.getClassroomLeaderboard(id);
        }

        // ✅ Get Classroom Statistics for Student
        @GetMapping("/classrooms/{id}/statistics")
        public java.util.Map<String, Object> getClassroomStatistics(@PathVariable Long id) {
                return classroomService.getClassroomStatistics(id);
        }
}
