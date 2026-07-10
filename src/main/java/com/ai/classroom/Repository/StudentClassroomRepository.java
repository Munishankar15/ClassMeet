package com.ai.classroom.Repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ai.classroom.Entity.StudentClassroom;

@Repository
public interface StudentClassroomRepository
        extends JpaRepository<StudentClassroom, Long> {

    // ✅ STEP 3 SUPPORT (ADD THIS)
    boolean existsByStudentIdAndClassroomId(
            Long studentId,
            Long classroomId
    );

    java.util.List<StudentClassroom> findByClassroomId(Long classroomId);

    java.util.List<StudentClassroom> findByStudentId(Long studentId);
}
