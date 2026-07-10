package com.ai.classroom.Service;

import com.ai.classroom.Entity.Meeting;
import java.util.List;
import java.util.Map;

public interface AttendanceService {
    
    Map<String, Object> getAttendanceReport(Long meetingId);
    
    byte[] exportPdfReport(Long meetingId);
    
    byte[] exportExcelReport(Long meetingId);
    
    String exportCsvReport(Long meetingId);
    
    List<Map<String, Object>> getClassroomAttendanceHistory(Long classroomId);
    
    Map<String, Object> getStudentAttendanceAnalytics(Long studentId);

    void enableAttendance(Long meetingId);
    void disableAttendance(Long meetingId);
    void markAttendance(Long meetingId, String studentEmail);
}
