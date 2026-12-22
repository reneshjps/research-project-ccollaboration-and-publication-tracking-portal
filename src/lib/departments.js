const displayCodes = {
  AI_DS: 'AI & DS',
  AI_ML: 'AI & ML',
}

export function getDepartmentLabel(department) {
  if (!department) return 'Department not assigned'
  const code = displayCodes[department.code] || department.code
  return code ? `${department.name} (${code})` : department.name
}
