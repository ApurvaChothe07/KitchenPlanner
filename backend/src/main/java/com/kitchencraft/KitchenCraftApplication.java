package com.kitchencraft;

import com.kitchencraft.layout.AiProviderProperties;
import com.kitchencraft.layout.LayoutRulesProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties({LayoutRulesProperties.class, AiProviderProperties.class})
public class KitchenCraftApplication {

    public static void main(String[] args) {
        SpringApplication.run(KitchenCraftApplication.class, args);
    }
}
