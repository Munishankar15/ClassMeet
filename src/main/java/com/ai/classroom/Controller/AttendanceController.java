package com.ai.classroom.Controller;

import com.ai.classroom.Entity.Meeting;
import com.ai.classroom.Service.AttendanceService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/attendance")
public class AttendanceController {

    @Autowired
    private AttendanceService attendanceService;

    @GetMapping("/report/{meetingId}")
    public Map<String, Object> getAttendanceReport(@PathVariable Long meetingId) {
        return attendanceService.getAttendanceReport(meetingId);
    }

    @GetMapping("/export/pdf/{meetingId}")
    public ResponseEntity<byte[]> exportPdf(@PathVariable Long meetingId) {
        byte[] pdfBytes = attendanceService.exportPdfReport(meetingId);
        
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDispositionFormData("attachment", "attendance_report_" + meetingId + ".pdf");
        headers.setCacheControl("must-revalidate, post-check=0, pre-check=0");
        
        return new ResponseEntity<>(pdfBytes, headers, HttpStatus.OK);
    }

    @GetMapping("/export/excel/{meetingId}")
    public ResponseEntity<byte[]> exportExcel(@PathVariable Long meetingId) {
        byte[] excelBytes = attendanceService.exportExcelReport(meetingId);
        
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
        headers.setContentDispositionFormData("attachment", "attendance_report_" + meetingId + ".xlsx");
        
        return new ResponseEntity<>(excelBytes, headers, HttpStatus.OK);
    }

    @GetMapping("/export/csv/{meetingId}")
    public ResponseEntity<String> exportCsv(@PathVariable Long meetingId) {
        String csvContent = attendanceService.exportCsvReport(meetingId);
        
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("text/csv"));
        headers.setContentDispositionFormData("attachment", "attendance_report_" + meetingId + ".csv");
        
        return new ResponseEntity<>(csvContent, headers, HttpStatus.OK);
    }
    @GetMapping("/history/classroom/{classroomId}")
    public List<Map<String, Object>> getClassroomHistory(@PathVariable Long classroomId) {
        return attendanceService.getClassroomAttendanceHistory(classroomId);
    }

    @GetMapping("/student/{studentId}")
    public Map<String, Object> getStudentAnalytics(@PathVariable Long studentId) {
        return attendanceService.getStudentAttendanceAnalytics(studentId);
    }

    @PostMapping("/enable/{meetingId}")
    public ResponseEntity<?> enableAttendance(@PathVariable Long meetingId) {
        try {
            attendanceService.enableAttendance(meetingId);
            return ResponseEntity.ok(Map.of("message", "Attendance enabled"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/disable/{meetingId}")
    public ResponseEntity<?> disableAttendance(@PathVariable Long meetingId) {
        try {
            attendanceService.disableAttendance(meetingId);
            return ResponseEntity.ok(Map.of("message", "Attendance disabled"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/mark/{meetingId}")
    public ResponseEntity<?> markAttendance(@PathVariable Long meetingId, java.security.Principal principal) {
        try {
            attendanceService.markAttendance(meetingId, principal.getName());
            return ResponseEntity.ok(Map.of("message", "Attendance marked successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
