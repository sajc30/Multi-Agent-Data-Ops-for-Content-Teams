/**
 * Extract JSON from a string that might be wrapped in markdown code blocks
 */
export function extractJSON(content: string): string {
  // Try to find JSON in markdown code blocks
  const jsonBlockMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonBlockMatch) {
    return jsonBlockMatch[1].trim();
  }
  
  // Try to find JSON object directly
  const jsonObjectMatch = content.match(/\{[\s\S]*\}/);
  if (jsonObjectMatch) {
    return jsonObjectMatch[0];
  }
  
  // Return original content
  return content.trim();
}
