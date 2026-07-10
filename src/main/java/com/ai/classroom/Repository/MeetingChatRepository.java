package com.ai.classroom.Repository;

import com.ai.classroom.Entity.MeetingChat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MeetingChatRepository extends JpaRepository<MeetingChat, Long> {
    List<MeetingChat> findByMeetingIdOrderByTimestampAsc(Long meetingId);
}
