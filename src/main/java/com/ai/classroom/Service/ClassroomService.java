package com.ai.classroom.Service;

import com.ai.classroom.Entity.Classroom;
import java.util.List;

public interface ClassroomService {

    Classroom createClassroom(Classroom classroom);

    List<Classroom> getClassroomsByStaff(Long staffId);

    // ✅ Student features
    void joinClassroom(String email, String classroomCode);

    List<Classroom> getStudentClassrooms(String email);

    void deleteClassroom(Long classroomId, Long staffId);

    // ✅ Staff features
    java.util.Map<String, Object> getDashboardStats(Long staffId);
    java.util.Map<Long, java.util.Map<String, Object>> getClassroomsStats(Long staffId);
    java.util.Map<String, Object> getAnalytics(Long staffId);
    java.util.List<java.util.Map<String, Object>> getClassroomStudents(Long classroomId);
    
    Classroom getClassroomById(Long id);
    java.util.List<java.util.Map<String, Object>> getClassroomLeaderboard(Long classroomId);
    java.util.Map<String, Object> getClassroomStatistics(Long classroomId);
    Classroom updateClassroom(Long id, Classroom updatedClassroom, Long staffId);
}
