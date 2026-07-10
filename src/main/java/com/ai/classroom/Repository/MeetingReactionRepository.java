package com.ai.classroom.Repository;

import com.ai.classroom.Entity.MeetingReaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MeetingReactionRepository extends JpaRepository<MeetingReaction, Long> {
    List<MeetingReaction> findByMeetingId(Long meetingId);
}
