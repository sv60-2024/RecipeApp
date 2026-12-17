package com.recipeapp.backend.dto;

import jakarta.validation.constraints.Size;

// Odluka administratora o predlogu. Koja polja se koriste zavisi od odluke:
// prihvatanje - categoryName (ako se izostavi, koristi se predloženi naziv),
// druga kategorija - categoryId, odbijanje - samo comment.
public class ProposalDecisionRequest {

    @Size(max = 50)
    private String categoryName;

    private Long categoryId;

    @Size(max = 500)
    private String comment;

    public ProposalDecisionRequest() {
    }

    public String getCategoryName() {
        return categoryName;
    }

    public void setCategoryName(String categoryName) {
        this.categoryName = categoryName;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(Long categoryId) {
        this.categoryId = categoryId;
    }

    public String getComment() {
        return comment;
    }

    public void setComment(String comment) {
        this.comment = comment;
    }
}
