// Synthetic display names are independent of the access export and its original identities.
const surnames =
  '王李张赵陈刘杨黄周吴徐孙胡朱林何郭马罗梁宋郑谢韩唐冯于董萧程袁邓许傅沈曾彭吕苏卢蒋蔡贾丁魏薛叶阎余潘杜戴夏钟汪田任姜范方石姚'

export const demoRoster = Array.from(surnames, (surname, index) => ({
  student_id: 'MOCK2026' + String(index + 1).padStart(4, '0'),
  name: surname + '*****',
}))

// Keep the original Zhang/P001 pairing; all other pairings are one-to-one.
export const accessSampleBindings = new Map(
  demoRoster.map((student, index) => {
    const personNumber = [3, 2, 1][index] ?? index + 1
    return [student.student_id, '人员P' + String(personNumber).padStart(3, '0')]
  }),
)
