package com.ai.classroom.Controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/staff")
public class StaffController {

    @GetMapping("/dashboard")
    public String staffDashboard() {
        return "Staff dashboard";
    }
}

