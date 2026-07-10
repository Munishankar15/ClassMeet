package com.ai.classroom;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import com.ai.classroom.Repository.UserRepository;
import com.ai.classroom.Entity.User;

@SpringBootTest
class AiClassroomExamApplicationTests {

	@Autowired
	private PasswordEncoder passwordEncoder;

	@Autowired
	private UserRepository userRepository;

	@Test
	void contextLoads() {
		userRepository.findByEmail("staff_test_meet@example.com").ifPresent(u -> {
			u.setPassword(passwordEncoder.encode("password123"));
			userRepository.save(u);
			System.out.println("--- UPDATED STAFF PASSWORD SUCCESS ---");
		});
		userRepository.findByEmail("student_test_meet@example.com").ifPresent(u -> {
			u.setPassword(passwordEncoder.encode("password123"));
			userRepository.save(u);
			System.out.println("--- UPDATED STUDENT PASSWORD SUCCESS ---");
		});
	}

}

