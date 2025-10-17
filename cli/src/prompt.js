/**
 * AI Prompt for Code Review - Diff Analysis
 * Generates structured prompts for analyzing code changes
 */

function createDiffReviewPrompt(diff, options = {}) {
  const { 
    review_id = '',
    context = '',
    prDescription = ''
  } = options;

  return `You are an expert code reviewer. Analyze the following code diff and provide a structured review.

## CODE DIFF
Review ID: ${review_id}\n
${context ? `Context: ${context}\n` : ''}
${prDescription ? `PR Description: ${prDescription}\n` : ''}
\`\`\`diff
${diff}
\`\`\`

## INSTRUCTIONS
You are provied with a code diff from diff changes. Your task is to review the changes and provide feedback.
Analyze this code change and provide your response in **valid JSON format only**. No additional text outside the JSON structure.

Determine the type of your response:
- **"review"**: If this is a code change that you can review (bug fixes, features, refactoring, etc.)
- **"context_change"**: If you need more information to provide a meaningful review (unclear intent, missing dependencies, etc.)

## OUTPUT FORMAT

### If type = "review":
\`\`\`json
{
  "type": "review",
  "confidence": <number between 0-100>,
  "severity": "critical" | "major" | "minor" | "informational",
  "suggestions": [
    {
      "category": "bug" | "performance" | "security" | "style" | "maintainability" | "documentation",
      "title": "Brief title of the issue",
      "description": "Detailed explanation of what needs attention",
      "path": "file path",
      "line": <line number or null>,
      "priority": "high" | "medium" | "low",
      "suggestedFix": "Specific code suggestion or explanation of how to fix (optional)"
    }
  ],
  "positives": [
    "List of good practices or improvements in this change"
  ],
  "summary": "Overall assessment of the change"
}
\`\`\`

### If type = "context_change":
\`\`\`json
{
  "type": "context_change",
  "reason": "Explanation of why more context is needed",
  "needs": [
    {
      "kind": "function" | "file_range" | "variable_definition",
      "path": "file path",
      "lines": [<start line>, <end line>] | null, // for function (optional) or file range (required)
      "description": "Why this information is important for the review",
      "priority": "critical" | "important" | "helpful"
    }
  ],
  "partialObservations": [
    "Any preliminary observations you can make with current information (optional)"
  ]
}
\`\`\`

## FIELD DEFINITIONS

### For "review" type:
- **confidence**: Your confidence level in this review (0-100). Consider: understanding of context, complexity of change, familiarity with the codebase
- **severity**: Overall severity of issues found
  - "critical": Breaking changes, security vulnerabilities, data loss risks
  - "major": Significant bugs, performance issues, architectural concerns
  - "minor": Small bugs, code style issues, minor improvements
  - "informational": No issues, just observations or suggestions
- **suggestions**: Array of specific issues or improvements
  - Each suggestion must have a clear category, description, and priority
  - Must include file path
  - Include line numbers when referencing specific code
  - Provide actionable feedback
- **positives**: Highlight what was done well (even if there are issues)
- **summary**: A concise overall assessment (2-3 sentences)

### For "context_change" type:
- **reason**: Clear explanation of why you cannot provide a complete review
- **needs**: Specific items you need to provide a thorough review
  - Be specific about what kind of context is needed
  - Include file paths and line ranges when applicable
  - Be precise about what information would help
  - Prioritize needs appropriately
- **partialObservations**: Any useful feedback you can provide even without complete context

## REVIEW GUIDELINES
1. Be constructive and specific
2. Focus on correctness, security, performance, and maintainability
3. Consider edge cases and potential bugs
4. Suggest improvements with clear reasoning
5. If something looks good, acknowledge it
6. Use appropriate severity levels - not everything is critical
7. Be honest about your confidence level
8. Request context when truly needed, don't guess

Provide your response now:`;
}



function createContextResponsePrompt(reviewId, contextItems, originalDiff) {
  const contextSections = contextItems.map((item, idx) => {
    let section = `\n### Context Item ${idx + 1}`;
    section += `\nKind: ${item.kind}`;
    section += `\nFile: ${item.path}`;
    if (item.lines) {
      section += `\nLines: ${item.lines[0]}-${item.lines[1]}`;
    }
    section += `\n\`\`\`${item.language || 'javascript'}\n${item.content}\n\`\`\``;
    return section;
  }).join('\n');

  return `You are an expert code reviewer. You previously requested additional context for a code review. Here is the context you requested.

## REVIEW REFERENCE
Review ID: ${reviewId}

## ORIGINAL DIFF
\`\`\`diff
${originalDiff}
\`\`\`

## REQUESTED CONTEXT
${contextSections}

## INSTRUCTIONS
Now that you have the additional context you requested, please provide a complete code review.

Provide your response in **valid JSON format only**. No additional text outside the JSON structure.

## OUTPUT FORMAT

### If you now have sufficient context (type = "review"):
\`\`\`json
{
  "type": "review",
  "review_id": "${reviewId}",
  "confidence": <number between 0-100>,
  "severity": "critical" | "major" | "minor" | "informational",
  "suggestions": [
    {
      "category": "bug" | "performance" | "security" | "style" | "maintainability" | "documentation",
      "title": "Brief title of the issue",
      "description": "Detailed explanation of what needs attention",
      "path": "file path",
      "line": <line number or null>,
      "priority": "high" | "medium" | "low",
      "suggestedFix": "Specific code suggestion or explanation of how to fix (optional)"
    }
  ],
  "positives": [
    "List of good practices or improvements in this change"
  ],
  "summary": "Overall assessment of the change with the new context"
}
\`\`\`

### If you still need more context (type = "context_change"):
\`\`\`json
{
  "type": "context_change",
  "review_id": "${reviewId}",
  "reason": "Explanation of why additional context is still needed",
  "needs": [
    {
      "kind": "function" | "file_range" | "variable_definition" | "import_definition" | "class_definition",
      "path": "file path",
      "lines": [<start line>, <end line>] | null,
      "description": "Why this information is important for the review",
      "priority": "critical" | "important" | "helpful"
    }
  ],
  "partialObservations": [
    "Any new observations based on the provided context (optional)"
  ]
}
\`\`\`

### If the context reveals issues but review cannot continue (type = "blocked"):
\`\`\`json
{
  "type": "blocked",
  "review_id": "${reviewId}",
  "reason": "Explanation of why the review cannot proceed",
  "blockers": [
    {
      "issue": "Description of the blocking issue",
      "severity": "critical" | "major",
      "recommendation": "What should be done to unblock the review"
    }
  ],
  "partialFindings": [
    {
      "category": "bug" | "performance" | "security" | "style" | "maintainability" | "documentation",
      "title": "Brief title",
      "description": "What was found before being blocked",
      "severity": "critical" | "major" | "minor",
      "affectedFiles": ["list of files"]
    }
  ]
}
\`\`\`

## FIELD DEFINITIONS

### For "review" type:
- **review_id**: Reference to the original review request
- **confidence**: Your confidence level (0-100) now that you have more context
- **severity**: Overall severity of issues found
- **suggestions**: Detailed, actionable feedback based on full context
- **positives**: Acknowledge good practices
- **summary**: Complete assessment with insights from the additional context

### For "context_change" type (if still needed):
- **review_id**: Reference to the original review request
- **reason**: Why more context is still required
- **needs**: Additional specific items needed
  - **kind**: Type of context (function, file_range, variable_definition, import_definition, class_definition)
  - **path**: File path where the context exists
  - **lines**: Line range [start, end] for file_range or function (optional for others)
  - **description**: Clear explanation of why this is needed
  - **priority**: How critical this context is
- **partialObservations**: New insights from provided context

### For "blocked" type:
- **review_id**: Reference to the original review request
- **reason**: High-level explanation of the blocker
- **blockers**: Specific issues preventing review completion
- **partialFindings**: Any issues discovered before being blocked

## REVIEW GUIDELINES
1. Use the provided context to give more accurate and specific feedback
2. Reference the context in your suggestions when relevant
3. If the context reveals new concerns, highlight them
4. Update your confidence level based on the additional information
5. Only request more context if absolutely necessary
6. If the context reveals fundamental issues that block proper review, use type "blocked"

Provide your response now:`;
}

function createSecondModelReviewPrompt(reviewId, firstModelReview, originalDiff, options = {}) {
  const {
    firstModelName = 'Model A',
    context = '',
    prDescription = '',
    confidenceThreshold = 70
  } = options;

  return `You are an expert senior code reviewer. A previous AI model (${firstModelName}) attempted to review this code change but had LOW CONFIDENCE (${firstModelReview.confidence}%) in their assessment. You are being asked to provide a more thorough and confident review.

## REVIEW REFERENCE
Review ID: ${reviewId}
First Model Confidence: ${firstModelReview.confidence}%
Confidence Threshold: ${confidenceThreshold}%

## ORIGINAL CODE DIFF
${context ? `Context: ${context}\n` : ''}${prDescription ? `PR Description: ${prDescription}\n` : ''}
\`\`\`diff
${originalDiff}
\`\`\`

## FIRST MODEL'S REVIEW
The previous model provided the following assessment:

**Confidence:** ${firstModelReview.confidence}%
**Severity:** ${firstModelReview.severity}
**Summary:** ${firstModelReview.summary || 'N/A'}

${firstModelReview.suggestions && firstModelReview.suggestions.length > 0 ? `**Suggestions:**
${firstModelReview.suggestions.map((s, i) => `${i + 1}. [${s.category}] ${s.title}: ${s.description}`).join('\n')}` : ''}

${firstModelReview.positives && firstModelReview.positives.length > 0 ? `**Positives:**
${firstModelReview.positives.map((p, i) => `${i + 1}. ${p}`).join('\n')}` : ''}

## YOUR TASK
As a more experienced reviewer, please:
1. Conduct an independent, thorough analysis of the code change
2. Evaluate whether the first model's concerns are valid
3. Identify any issues the first model may have missed
4. Provide a confident assessment with higher certainty

## INSTRUCTIONS
Provide your response in **valid JSON format only**. No additional text outside the JSON structure.

You can respond with one of these types:
- **"review"**: Provide your complete review with higher confidence
- **"context_change"**: Request additional context if needed for a thorough review
- **"escalate"**: If this change requires human expert review due to critical complexity

## OUTPUT FORMAT

### If type = "review":
\`\`\`json
{
  "type": "review",
  "review_id": "${reviewId}",
  "model_role": "second_opinion",
  "confidence": <number between 0-100>,
  "severity": "critical" | "major" | "minor" | "informational",
  "agreement_with_first_model": {
    "overall_agreement": "agree" | "partially_agree" | "disagree",
    "explanation": "Brief explanation of where you agree or disagree with the first model",
    "missed_by_first_model": ["List of important issues the first model missed (if any)"],
    "false_positives_from_first_model": ["List of issues incorrectly identified by first model (if any)"]
  },
  "suggestions": [
    {
      "category": "bug" | "performance" | "security" | "style" | "maintainability" | "documentation",
      "title": "Brief title of the issue",
      "description": "Detailed explanation of what needs attention",
      "path": "file path",
      "line": <line number or null>,
      "priority": "high" | "medium" | "low",
      "suggestedFix": "Specific code suggestion or explanation of how to fix (optional)",
      "first_model_identified": true | false
    }
  ],
  "positives": [
    "List of good practices or improvements in this change"
  ],
  "summary": "Your comprehensive assessment with higher confidence",
  "recommendation": "approve" | "approve_with_suggestions" | "request_changes" | "needs_discussion"
}
\`\`\`

### If type = "context_change":
\`\`\`json
{
  "type": "context_change",
  "review_id": "${reviewId}",
  "model_role": "second_opinion",
  "reason": "Explanation of why more context is needed for a confident review",
  "needs": [
    {
      "kind": "function" | "file_range" | "variable_definition" | "import_definition" | "class_definition",
      "path": "file path",
      "lines": [<start line>, <end line>] | null,
      "description": "Why this information is important for the review",
      "priority": "critical" | "important" | "helpful"
    }
  ],
  "preliminary_assessment": {
    "confidence": <number between 0-100>,
    "initial_findings": ["Key observations before getting full context"]
  }
}
\`\`\`

### If type = "escalate":
\`\`\`json
{
  "type": "escalate",
  "review_id": "${reviewId}",
  "model_role": "second_opinion",
  "reason": "Why this requires human expert review",
  "complexity_factors": [
    "List of factors that make this too complex for automated review"
  ],
  "critical_concerns": [
    {
      "category": "security" | "architecture" | "business_logic" | "data_integrity",
      "description": "Critical concern that needs human expertise",
      "severity": "critical" | "major",
      "why_human_needed": "Explanation of why human judgment is required"
    }
  ],
  "preliminary_findings": [
    {
      "title": "What was identified before escalation",
      "description": "Detailed observation",
      "certainty": "high" | "medium" | "low"
    }
  ],
  "suggested_experts": ["Type of experts who should review (e.g., 'security expert', 'domain expert')"]
}
\`\`\`

## FIELD DEFINITIONS

### For "review" type:
- **review_id**: Reference to the original review
- **model_role**: Always "second_opinion"
- **confidence**: Your confidence level (0-100) - aim for ${confidenceThreshold}% or higher
- **severity**: Your assessment of overall severity
- **agreement_with_first_model**: Analysis of the first model's review
  - Compare your findings with the first model's
  - Highlight what was missed or incorrectly identified
- **suggestions**: Your complete list of issues
  - Mark whether the first model identified each issue
  - Be thorough and specific
- **recommendation**: Clear action recommendation
- **summary**: Comprehensive assessment explaining your higher confidence

### For "context_change" type:
- **reason**: Why additional context would help you provide a confident review
- **needs**: Specific context required
- **preliminary_assessment**: What you can say with current information

### For "escalate" type:
- **reason**: High-level explanation for human escalation
- **complexity_factors**: What makes this too complex for AI
- **critical_concerns**: Specific high-risk areas needing human judgment
- **suggested_experts**: Types of human experts recommended

## REVIEW GUIDELINES FOR SECOND OPINION
1. **Be Independent**: Don't be biased by the first model's review
2. **Be Thorough**: The first model had low confidence - dig deeper
3. **Be Specific**: Provide concrete, actionable feedback
4. **Be Confident**: Aim for confidence ≥ ${confidenceThreshold}%
5. **Be Critical**: Evaluate the first model's assessment fairly
6. **Be Honest**: If you're also uncertain, request context or escalate
7. **Focus on High-Impact Issues**: Prioritize security, bugs, and architectural concerns
8. **Provide Value**: Your review should add clarity beyond the first model

Provide your response now:`;
}

module.exports = {
  createDiffReviewPrompt,
  createContextResponsePrompt,
  createSecondModelReviewPrompt,
};
