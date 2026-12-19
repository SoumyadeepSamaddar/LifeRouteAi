package com.liferoute.backend.dto.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties(ignoreUnknown = true)
public class MatchingResponseDto {

    @JsonProperty("donor_summary")
    private Map<String, Object> donorSummary;

    @JsonProperty("total_candidates_evaluated")
    private Integer totalCandidatesEvaluated;

    @JsonProperty("eligible_matches_count")
    private Integer eligibleMatchesCount;

    @JsonProperty("rejected_candidates_count")
    private Integer rejectedCandidatesCount;

    @JsonProperty("ranked_matches")
    private List<RankedMatchDto> rankedMatches;

    @JsonProperty("filtered_out_by_hard_rules")
    private List<RejectedCandidateDto> filteredOutByHardRules;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class RankedMatchDto {

        @JsonProperty("patient_id")
        private Long patientId;

        @JsonProperty("patient_name")
        private String patientName;

        @JsonProperty("blood_group")
        private String bloodGroup;

        @JsonProperty("ai_compatibility_score")
        private Double aiCompatibilityScore;

        @JsonProperty("urgency_score")
        private Double urgencyScore;

        @JsonProperty("star_rating")
        private Integer starRating;

        @JsonProperty("urgency_label")
        private String urgencyLabel;

        @JsonProperty("clinical_deltas")
        private Map<String, Object> clinicalDeltas;

        @JsonProperty("why_matched")
        private List<String> whyMatched;

        @JsonProperty("allocation_rank")
        private Integer allocationRank;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class RejectedCandidateDto {

        @JsonProperty("patient_id")
        private Long patientId;

        @JsonProperty("patient_name")
        private String patientName;

        @JsonProperty("reason")
        private String reason;
    }
}