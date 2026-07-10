package com.ai.classroom.Repository;

import com.ai.classroom.Entity.Announcement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {
    List<Announcement> findByClassroomIdOrderByCreatedAtDesc(Long classroomId);
}
