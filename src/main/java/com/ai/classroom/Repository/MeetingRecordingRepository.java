package com.ai.classroom.Repository;

import com.ai.classroom.Entity.MeetingRecording;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface MeetingRecordingRepository extends JpaRepository<MeetingRecording, Long> {
    List<MeetingRecording> findByMeetingId(Long meetingId);
    Optional<MeetingRecording> findFirstByMeetingIdOrderByCreatedAtDesc(Long meetingId);
}
