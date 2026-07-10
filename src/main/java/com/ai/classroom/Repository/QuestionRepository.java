package com.ai.classroom.Repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ai.classroom.Entity.Question;

@Repository
public interface QuestionRepository extends JpaRepository<Question, Long> {
    void deleteByExamId(Long examId);
    java.util.List<com.ai.classroom.Entity.Question> findByExamId(Long examId);
}
