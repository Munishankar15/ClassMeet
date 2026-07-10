package com.ai.classroom.Controller;

import java.security.Principal;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import com.ai.classroom.Entity.Classroom;
import com.ai.classroom.Entity.User;
import com.ai.classroom.Repository.UserRepository;
import com.ai.classroom.Service.ClassroomService;

@RestController
@RequestMapping("/api/staff")
public class ClassroomController {

    @Autowired
    private ClassroomService classroomService;

    @Autowired
    private UserRepository userRepository;

    @GetMapping("/profile")
    public User getProfile(Principal principal) {
        return userRepository.findByEmail(principal.getName()).orElseThrow();
    }

    @PostMapping("/createClassroom")
    public Classroom create(@RequestBody Classroom c, Principal principal) {

        User staff = userRepository
                .findByEmail(principal.getName())
                .orElseThrow();

        c.setStaffId(staff.getId());
        return classroomService.createClassroom(c);
    }

    // ✅ NEW: Get Staff Classrooms
    @GetMapping("/myClassrooms")
    public java.util.List<Classroom> getMyClassrooms(Principal principal) {
        User staff = userRepository
                .findByEmail(principal.getName())
                .orElseThrow();
        return classroomService.getClassroomsByStaff(staff.getId());
    }

    // ✅ NEW: Delete Classroom
    @DeleteMapping("/classroom/{id}")
    public void delete(@PathVariable Long id, Principal principal) {
        User staff = userRepository
                .findByEmail(principal.getName())
                .orElseThrow();
        classroomService.deleteClassroom(id, staff.getId());
    }

    // ✅ NEW: Get Staff Dashboard Stats
    @GetMapping("/dashboard-stats")
    public java.util.Map<String, Object> getDashboardStats(Principal principal) {
        User staff = userRepository
                .findByEmail(principal.getName())
                .orElseThrow();
        return classroomService.getDashboardStats(staff.getId());
    }

    // ✅ NEW: Get Stats Per Classroom
    @GetMapping("/myClassrooms/stats")
    public java.util.Map<Long, java.util.Map<String, Object>> getMyClassroomsStats(Principal principal) {
        User staff = userRepository
                .findByEmail(principal.getName())
                .orElseThrow();
        return classroomService.getClassroomsStats(staff.getId());
    }
    // ✅ NEW: Get Overall Analytics
    @GetMapping("/analytics")
    public java.util.Map<String, Object> getAnalytics(Principal principal) {
        User staff = userRepository
                .findByEmail(principal.getName())
                .orElseThrow();
        return classroomService.getAnalytics(staff.getId());
    }

    // ✅ NEW: Get Classroom Students Performance
    @GetMapping("/classroom/{id}/students")
    public java.util.List<java.util.Map<String, Object>> getClassroomStudents(@PathVariable Long id) {
        return classroomService.getClassroomStudents(id);
    }

    // ✅ NEW: Get Classrooms (Matching plural path)
    @GetMapping("/classrooms")
    public java.util.List<Classroom> getClassrooms(Principal principal) {
        User staff = userRepository.findByEmail(principal.getName()).orElseThrow();
        return classroomService.getClassroomsByStaff(staff.getId());
    }

    // ✅ NEW: Get Classroom Details
    @GetMapping("/classrooms/{id}")
    public Classroom getClassroomById(@PathVariable Long id) {
        return classroomService.getClassroomById(id);
    }

    // ✅ NEW: Update Classroom (Edit)
    @PutMapping("/classrooms/{id}")
    public Classroom updateClassroom(@PathVariable Long id, @RequestBody Classroom updatedClassroom, Principal principal) {
        User staff = userRepository.findByEmail(principal.getName()).orElseThrow();
        return classroomService.updateClassroom(id, updatedClassroom, staff.getId());
    }

    // ✅ NEW: Get Classroom Students (Plural mapping)
    @GetMapping("/classrooms/{id}/students")
    public java.util.List<java.util.Map<String, Object>> getClassroomsStudents(@PathVariable Long id) {
        return classroomService.getClassroomStudents(id);
    }

    // ✅ NEW: Get Classroom Leaderboard
    @GetMapping("/classrooms/{id}/leaderboard")
    public java.util.List<java.util.Map<String, Object>> getClassroomLeaderboard(@PathVariable Long id) {
        return classroomService.getClassroomLeaderboard(id);
    }

    // ✅ NEW: Get Classroom Statistics
    @GetMapping("/classrooms/{id}/statistics")
    public java.util.Map<String, Object> getClassroomStatistics(@PathVariable Long id) {
        return classroomService.getClassroomStatistics(id);
    }
}
