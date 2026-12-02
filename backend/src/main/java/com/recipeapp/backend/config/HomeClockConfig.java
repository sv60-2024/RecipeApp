package com.recipeapp.backend.config;

import java.time.Clock;
import java.time.ZoneId;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class HomeClockConfig {
    @Bean
    public Clock homeClock(@Value("${app.home.zone:Europe/Belgrade}") String zone) {
        return Clock.system(ZoneId.of(zone));
    }
}
