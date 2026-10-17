import { Role, type ScopedStudentStatus, type User } from '../types'
export function filterByScope<T extends ScopedStudentStatus>(rows: T[], user: User): T[] {
  switch (user.role) {
    case Role.Counselor:
      return user.college_id ? rows.filter((row) => row.college_id === user.college_id) : []
    case Role.DormManager:
      return user.building_id ? rows.filter((row) => row.building_id === user.building_id) : []
    case Role.Student:
      return user.student_id ? rows.filter((row) => row.student_id === user.student_id) : []
    default:
      return []
  }
}
