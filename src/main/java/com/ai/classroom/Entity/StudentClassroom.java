package com.ai.classroom.Entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import lombok.Data;

@Entity
@Data
public class StudentClassroom {

    @Id
    @GeneratedValue
    private Long id;

    public Long getId() {
		return id;
	}
	public void setId(Long id) {
		this.id = id;
	}
	public Long getStudentId() {
		return studentId;
	}
	public void setStudentId(Long studentId) {
		this.studentId = studentId;
	}
	public Long getClassroomId() {
		return classroomId;
	}
	public void setClassroomId(Long classroomId) {
		this.classroomId = classroomId;
	}
	private Long studentId;
    private Long classroomId;
    private Double attendancePercentage;
    private java.time.LocalDateTime joinedAt = java.time.LocalDateTime.now();

    public Double getAttendancePercentage() {
        return attendancePercentage;
    }

    public void setAttendancePercentage(Double attendancePercentage) {
        this.attendancePercentage = attendancePercentage;
    }

    public java.time.LocalDateTime getJoinedAt() {
        return joinedAt;
    }

    public void setJoinedAt(java.time.LocalDateTime joinedAt) {
        this.joinedAt = joinedAt;
    }
}

