package com.ai.classroom.Repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.ai.classroom.Entity.Classroom;

public interface ClassroomRepository extends JpaRepository<Classroom, Long> {

    Classroom findByClassroomCode(String classroomCode);

    // ✅ NEW
    List<Classroom> findByStaffId(Long staffId);
}
