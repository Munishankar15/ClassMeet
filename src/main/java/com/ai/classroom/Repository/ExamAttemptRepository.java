package com.ai.classroom.Repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ai.classroom.Entity.ExamAttempt;

@Repository
public interface ExamAttemptRepository
                extends JpaRepository<ExamAttempt, Long> {
        java.util.List<ExamAttempt> findByExamIdOrderByScoreDesc(Long examId);

        void deleteByExamId(Long examId);

        @org.springframework.transaction.annotation.Transactional
        void deleteByStudentEmail(String studentEmail);
}
