package com.ai.classroom.Repository;

import com.ai.classroom.Entity.MeetingMaterial;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MeetingMaterialRepository extends JpaRepository<MeetingMaterial, Long> {
    List<MeetingMaterial> findByMeetingIdOrderByCreatedAtAsc(Long meetingId);
}
