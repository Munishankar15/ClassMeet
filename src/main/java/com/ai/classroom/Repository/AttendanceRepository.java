package com.ai.classroom.Repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.ai.classroom.Entity.Attendance;
import java.util.List;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByMeetingId(Long meetingId);
    List<Attendance> findByStudentId(Long studentId);
}
