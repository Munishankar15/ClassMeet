package com.ai.classroom.Repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.ai.classroom.Entity.Notes;

public interface NotesRepository extends JpaRepository<Notes, Long> {
    List<Notes> findByClassroomId(Long classroomId);
    void deleteByFileUrl(String fileUrl);
}
