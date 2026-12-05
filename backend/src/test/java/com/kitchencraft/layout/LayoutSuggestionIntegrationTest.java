package com.kitchencraft.layout;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kitchencraft.entity.*;
import com.kitchencraft.repository.*;
import com.kitchencraft.security.JwtService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class LayoutSuggestionIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private DesignRepository designRepository;

    @Autowired
    private DesignCabinetRepository cabinetRepository;

    @Autowired
    private LayoutSuggestionRepository suggestionRepository;

    @Autowired
    private QuotationRepository quotationRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    private User owner;
    private User attacker;
    private Project ownerProject;
    private String ownerToken;
    private String attackerToken;

    @BeforeEach
    void setUp() {
        cleanDb();
        owner = userRepository.save(User.builder()
                .email("layout.owner@kitchencraft.com")
                .fullName("Layout Owner")
                .passwordHash(passwordEncoder.encode("Password123!"))
                .role(Role.ROLE_USER)
                .active(true)
                .build());

        attacker = userRepository.save(User.builder()
                .email("layout.attacker@kitchencraft.com")
                .fullName("Layout Attacker")
                .passwordHash(passwordEncoder.encode("Password123!"))
                .role(Role.ROLE_USER)
                .active(true)
                .build());

        ownerProject = projectRepository.save(Project.builder()
                .owner(owner)
                .name("AI Villa Kitchen")
                .status(ProjectStatus.IN_PLANNING)
                .build());

        ownerToken = "Bearer " + jwtService.generateToken(Map.of("userId", owner.getId()), owner);
        attackerToken = "Bearer " + jwtService.generateToken(Map.of("userId", attacker.getId()), attacker);
    }

    @AfterEach
    void tearDown() {
        cleanDb();
    }

    private void cleanDb() {
        suggestionRepository.deleteAll();
        quotationRepository.deleteAll();
        cabinetRepository.deleteAll();
        designRepository.deleteAll();
        projectRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    @DisplayName("16. Unauthorized user cannot generate, view, or select layouts for another user's project")
    void shouldRejectUnauthorizedProjectAccess() throws Exception {
        KitchenLayoutRequest req = buildSampleLayoutRequest(ownerProject.getId());

        mockMvc.perform(post("/api/v1/ai/layout-suggestions")
                        .header("Authorization", attackerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/projects/" + ownerProject.getId() + "/layouts")
                        .header("Authorization", attackerToken))
                .andExpect(status().isForbidden());

        LayoutSelectionRequest selection = LayoutSelectionRequest.builder()
                .layoutType(KitchenLayoutType.L_SHAPED)
                .roomRequest(req)
                .build();

        mockMvc.perform(post("/api/v1/projects/" + ownerProject.getId() + "/layouts/select")
                        .header("Authorization", attackerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(selection)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("17 & 18. Valid layout selection preserves measurements/obstacles and protects existing designs without confirmation")
    void shouldSelectLayoutAndPreventUnconfirmedOverwrite() throws Exception {
        KitchenLayoutRequest req = buildSampleLayoutRequest(ownerProject.getId());

        // Step A: Generate and persist layout suggestions
        MvcResult suggestRes = mockMvc.perform(post("/api/v1/ai/layout-suggestions")
                        .header("Authorization", ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.suggestionId").isNumber())
                .andExpect(jsonPath("$.recommendations", hasSize(5)))
                .andReturn();

        long suggestionId = objectMapper.readTree(suggestRes.getResponse().getContentAsString()).get("suggestionId").asLong();

        // Step B: Select L_SHAPED layout cleanly into new design v1
        LayoutSelectionRequest selectFirst = LayoutSelectionRequest.builder()
                .layoutType(KitchenLayoutType.L_SHAPED)
                .suggestionId(suggestionId)
                .createNewVersion(true)
                .roomRequest(req)
                .build();

        MvcResult selectRes = mockMvc.perform(post("/api/v1/projects/" + ownerProject.getId() + "/layouts/select")
                        .header("Authorization", ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(selectFirst)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.selectedLayout", is("L_SHAPED")))
                .andExpect(jsonPath("$.design.roomWidthMm", is(4500)))
                .andExpect(jsonPath("$.design.cabinets", hasSize(greaterThan(0))))
                .andExpect(jsonPath("$.design.layoutDataJson", containsString("openings")))
                .andReturn();

        long existingDesignId = objectMapper.readTree(selectRes.getResponse().getContentAsString())
                .get("design").get("id").asLong();

        // Step C: Attempt overwrite WITHOUT confirmation -> must reject with 409 Conflict!
        LayoutSelectionRequest unconfirmedOverwrite = LayoutSelectionRequest.builder()
                .layoutType(KitchenLayoutType.STRAIGHT)
                .suggestionId(suggestionId)
                .targetDesignId(existingDesignId)
                .createNewVersion(false)
                .confirmOverwriteExisting(false)
                .roomRequest(req)
                .build();

        mockMvc.perform(post("/api/v1/projects/" + ownerProject.getId() + "/layouts/select")
                        .header("Authorization", ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(unconfirmedOverwrite)))
                .andExpect(status().isConflict());

        // Step D: Confirm overwrite explicitly -> succeeds with 200 OK
        unconfirmedOverwrite.setConfirmOverwriteExisting(true);
        mockMvc.perform(post("/api/v1/projects/" + ownerProject.getId() + "/layouts/select")
                        .header("Authorization", ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(unconfirmedOverwrite)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.selectedLayout", is("STRAIGHT")))
                .andExpect(jsonPath("$.design.id", is((int) existingDesignId)))
                .andExpect(jsonPath("$.design.layoutType", is("STRAIGHT")));

        // Verify persisted suggestion history
        mockMvc.perform(get("/api/v1/projects/" + ownerProject.getId() + "/layouts")
                        .header("Authorization", ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].selectedLayout", is("STRAIGHT")));
    }

    private KitchenLayoutRequest buildSampleLayoutRequest(Long projectId) {
        return KitchenLayoutRequest.builder()
                .projectId(projectId)
                .unit(MeasurementUnit.MM)
                .roomShape(KitchenLayoutRequest.RoomShape.RECTANGULAR)
                .roomWidth(4500.0)
                .roomLength(3600.0)
                .ceilingHeight(2800.0)
                .openings(List.of(
                        KitchenLayoutRequest.OpeningInput.builder()
                                .type(KitchenLayoutRequest.OpeningType.WINDOW)
                                .wall(KitchenLayoutRequest.WallSide.TOP)
                                .offsetMm(1400)
                                .widthMm(1200)
                                .sillHeightMm(1000)
                                .build()
                ))
                .requiredAppliances(List.of(
                        KitchenLayoutRequest.ApplianceType.SINK,
                        KitchenLayoutRequest.ApplianceType.HOB
                ))
                .build();
    }
}
