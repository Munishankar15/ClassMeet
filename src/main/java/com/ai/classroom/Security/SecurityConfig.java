package com.ai.classroom.Security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {

    private final JwtFilter jwtFilter;

    public SecurityConfig(JwtFilter jwtFilter) {
        this.jwtFilter = jwtFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        http
                .csrf(csrf -> csrf.disable())
                .cors(org.springframework.security.config.Customizer.withDefaults()) // ✅ Enable CORS

                // ❗ IMPORTANT
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                // ✅ Disable X-Frame-Options so PDFs/images open in browser tabs
                .headers(headers -> headers
                        .frameOptions(frame -> frame.disable())
                        .xssProtection(xss -> xss.disable())
                )

                .authorizeHttpRequests(auth -> auth

                        // ✅ ALLOW STATIC FILES (HTML, JS, CSS)
                        .requestMatchers(
                                "/",
                                "/login.html",
                                "/staff.html",
                                "/student.html",
                                "/app.js",
                                "/css/**",
                                "/js/**",
                                "/images/**")
                        .permitAll()

                        // ✅ ALLOW AUTH, MATERIALS & WEBSOCKET APIs
                        .requestMatchers("/api/auth/**", "/api/materials/**", "/ws/**").permitAll()

                        // 📅 MEETINGS APIs
                        .requestMatchers("/api/meetings/**").hasAnyRole("STAFF", "STUDENT")

                        // 🔒 ROLE BASED APIs
                        .requestMatchers("/api/staff/**").hasRole("STAFF")
                        .requestMatchers("/api/student/**").hasRole("STUDENT")

                        // 📅 ATTENDANCE REPORT & EXPORTS SECURITY
                        .requestMatchers("/api/attendance/mark/**", "/api/attendance/student/**").hasAnyRole("STAFF", "STUDENT")
                        .requestMatchers("/api/attendance/**").hasRole("STAFF")

                        // 🔐 EVERYTHING ELSE
                        .anyRequest().authenticated())

                // ❗ JWT FILTER AFTER permitAll()
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public org.springframework.web.cors.CorsConfigurationSource corsConfigurationSource() {
        org.springframework.web.cors.CorsConfiguration configuration = new org.springframework.web.cors.CorsConfiguration();
        configuration.setAllowedOriginPatterns(java.util.List.of("*")); // ✅ Allow All for Dev
        configuration.setAllowedMethods(java.util.List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(java.util.List.of("*"));
        configuration.setAllowCredentials(true);

        org.springframework.web.cors.UrlBasedCorsConfigurationSource source = new org.springframework.web.cors.UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
