package com.kitchencraft.layout;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST API endpoints for deterministic kitchen layout feasibility validation,
 * AI-assisted layout recommendations, and safe layout selection into designs.
 */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "AI Layout Assistant", description = "Deterministic geometry feasibility engine and AI-assisted kitchen layout recommendations")
@SecurityRequirement(name = "Bearer Authentication")
public class LayoutSuggestionController {

    private final LayoutRecommendationService recommendationService;

    @PostMapping("/ai/layout-suggestions")
    @Operation(summary = "Generate AI kitchen layout suggestions",
            description = "Runs deterministic Java geometry & clearance checks, ranks all 5 layouts, and enriches explanations via backend LLM provider.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Layout suggestions generated"),
            @ApiResponse(responseCode = "400", description = "Invalid room measurements or constraints"),
            @ApiResponse(responseCode = "403", description = "Project access denied"),
            @ApiResponse(responseCode = "429", description = "AI rate limit exceeded")
    })
    public ResponseEntity<LayoutSuggestionResponse> generateAiLayoutSuggestions(
            @Valid @RequestBody KitchenLayoutRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(recommendationService.generateSuggestions(request, userDetails.getUsername()));
    }

    @PostMapping("/layouts/validate")
    @Operation(summary = "Validate kitchen layout feasibility",
            description = "Performs deterministic physical geometry, obstacle, clearance, and budget validation without calling an external LLM.")
    public ResponseEntity<LayoutSuggestionResponse> validateLayouts(
            @Valid @RequestBody KitchenLayoutRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(recommendationService.validateLayouts(request, userDetails.getUsername()));
    }

    @PostMapping("/projects/{projectId}/layouts/select")
    @Operation(summary = "Select layout into project design",
            description = "Initializes a design with deterministic starter cabinets and preserved obstacles. Never overwrites existing designs without confirmation.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Layout initialized in new design version"),
            @ApiResponse(responseCode = "200", description = "Layout applied to confirmed existing design"),
            @ApiResponse(responseCode = "400", description = "Selected layout is physically infeasible"),
            @ApiResponse(responseCode = "403", description = "Project access denied"),
            @ApiResponse(responseCode = "409", description = "Overwrite confirmation required for existing saved design")
    })
    public ResponseEntity<LayoutSelectionResponse> selectLayout(
            @PathVariable Long projectId,
            @Valid @RequestBody LayoutSelectionRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        LayoutSelectionResponse response = recommendationService.selectLayout(projectId, request, userDetails.getUsername());
        HttpStatus status = response.isCreatedNewVersion() ? HttpStatus.CREATED : HttpStatus.OK;
        return ResponseEntity.status(status).body(response);
    }

    @GetMapping("/projects/{projectId}/layouts")
    @Operation(summary = "Get persisted AI layout suggestions for project",
            description = "Returns saved layout suggestion sessions for the specified owned project.")
    public ResponseEntity<List<LayoutSuggestionSummaryResponse>> getProjectLayouts(
            @PathVariable Long projectId,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(recommendationService.getProjectSuggestions(projectId, userDetails.getUsername()));
    }
}
