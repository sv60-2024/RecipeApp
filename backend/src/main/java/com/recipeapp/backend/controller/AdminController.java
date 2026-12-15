package com.recipeapp.backend.controller;

import com.recipeapp.backend.dto.AdminUserDTO;
import com.recipeapp.backend.service.AdminService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/test")
    public ResponseEntity<String> testAdmin() {
        return ResponseEntity.ok("Welcome, Admin!");
    }

    @GetMapping("/users")
    public ResponseEntity<List<AdminUserDTO>> getAllUsers() {
        return ResponseEntity.ok(adminService.getAllUsers());
    }

    @PatchMapping("/users/{id}/promote")
    public ResponseEntity<AdminUserDTO> promoteUser(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.promoteUser(id));
    }
}