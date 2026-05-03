export type Lang = 'ar' | 'en';

export const translations: Record<string, Record<Lang, string>> = {
  // App
  appName: { ar: 'بيرث أوف دريم', en: 'Birth Of Dream' },
  appTagline: { ar: 'إدارة المشاريع', en: 'Project Management' },

  // Auth
  login: { ar: 'تسجيل الدخول', en: 'Login' },
  signup: { ar: 'إنشاء حساب', en: 'Sign Up' },
  email: { ar: 'البريد الإلكتروني', en: 'Email' },
  password: { ar: 'كلمة المرور', en: 'Password' },
  fullName: { ar: 'الاسم الكامل', en: 'Full Name' },
  phone: { ar: 'رقم الهاتف', en: 'Phone Number' },
  chooseSpace: { ar: 'اختر الفضاء الخاص بك', en: 'Choose Your Space' },
  chooseSpaceSub: { ar: 'اختر الفضاء الذي ستنضم إليه', en: 'Select the space you will join' },
  alreadyHaveAccount: { ar: 'لديك حساب بالفعل؟', en: 'Already have an account?' },
  noAccount: { ar: 'ليس لديك حساب؟', en: "Don't have an account?" },
  loginBtn: { ar: 'دخول', en: 'Sign In' },
  signupBtn: { ar: 'إنشاء الحساب', en: 'Create Account' },
  logout: { ar: 'تسجيل الخروج', en: 'Logout' },
  loggingIn: { ar: 'جارٍ الدخول...', en: 'Signing in...' },
  signingUp: { ar: 'جارٍ الإنشاء...', en: 'Creating account...' },

  // Nav
  dashboard: { ar: 'لوحة التحكم', en: 'Dashboard' },
  tasks: { ar: 'المهام', en: 'Tasks' },
  members: { ar: 'الأعضاء', en: 'Members' },
  settings: { ar: 'الإعدادات', en: 'Settings' },
  data: { ar: 'البيانات', en: 'Data' },
  spaces: { ar: 'الفضاءات', en: 'Spaces' },
  overview: { ar: 'نظرة عامة', en: 'Overview' },

  // Spaces
  addSpace: { ar: '+ إضافة فضاء', en: '+ Add Space' },
  spaceModalNew: { ar: 'فضاء جديد', en: 'New Space' },
  spaceModalEdit: { ar: 'تعديل الفضاء', en: 'Edit Space' },
  spaceName: { ar: 'اسم الفضاء', en: 'Space Name' },
  spaceColor: { ar: 'اللون', en: 'Color' },
  deleteSpace: { ar: 'حذف الفضاء', en: 'Delete Space' },
  noSpaces: { ar: 'لا توجد فضاءات بعد', en: 'No spaces yet' },
  noSpacesSub: { ar: 'أنشئ فضاءً لتنظيم عملك', en: 'Create a space to organize your work' },

  // Tasks
  addTask: { ar: '+ إضافة مهمة', en: '+ Add Task' },
  taskModalNew: { ar: 'مهمة جديدة', en: 'New Task' },
  taskModalEdit: { ar: 'تعديل المهمة', en: 'Edit Task' },
  taskName: { ar: 'اسم المهمة', en: 'Task Name' },
  taskDesc: { ar: 'الوصف', en: 'Description' },
  taskStatus: { ar: 'الحالة', en: 'Status' },
  taskPriority: { ar: 'الأولوية', en: 'Priority' },
  taskDeadline: { ar: 'الموعد النهائي', en: 'Deadline' },
  taskStart: { ar: 'تاريخ البدء', en: 'Start Date' },
  taskAssignees: { ar: 'المكلفون', en: 'Assignees' },
  taskProgress: { ar: 'التقدم', en: 'Progress' },
  taskNotes: { ar: 'ملاحظات', en: 'Notes' },
  taskActivity: { ar: 'النشاط', en: 'Activity' },
  noTasks: { ar: 'لا توجد مهام بعد', en: 'No tasks yet' },
  noTasksSub: { ar: 'أضف مهمة جديدة للبدء', en: 'Add a new task to get started' },
  sendReminder: { ar: 'إرسال تذكير', en: 'Send Reminder' },
  addNote: { ar: 'إضافة ملاحظة', en: 'Add Note' },
  noActivity: { ar: 'لا يوجد نشاط بعد', en: 'No activity yet' },

  // Status
  todo: { ar: 'قيد الانتظار', en: 'To Do' },
  inprogress: { ar: 'قيد التنفيذ', en: 'In Progress' },
  review: { ar: 'قيد المراجعة', en: 'Review' },
  done: { ar: 'منجز', en: 'Done' },
  blocked: { ar: 'محظور', en: 'Blocked' },

  // Priority
  low: { ar: 'منخفض', en: 'Low' },
  med: { ar: 'متوسط', en: 'Medium' },
  high: { ar: 'مرتفع', en: 'High' },
  urgent: { ar: 'عاجل', en: 'Urgent' },

  // Members
  addMember: { ar: '+ إضافة عضو', en: '+ Add Member' },
  memberModalNew: { ar: 'إضافة عضو', en: 'Add Member' },
  memberModalEdit: { ar: 'تعديل العضو', en: 'Edit Member' },
  memberName: { ar: 'الاسم', en: 'Name' },
  memberRole: { ar: 'الدور', en: 'Role' },
  memberPhone: { ar: 'رقم الهاتف', en: 'Phone Number' },
  memberColor: { ar: 'اللون', en: 'Color' },
  shiftStart: { ar: 'بداية الشيفت', en: 'Shift Start' },
  shiftEnd: { ar: 'نهاية الشيفت', en: 'Shift End' },
  noMembers: { ar: 'لا يوجد أعضاء بعد', en: 'No members yet' },
  noMembersSub: { ar: 'أضف أعضاء لبدء التعاون', en: 'Add members to start collaborating' },

  // Data / Folders
  newFolder: { ar: 'مجلد جديد', en: 'New Folder' },
  newNote: { ar: 'ملاحظة جديدة', en: 'New Note' },
  folderName: { ar: 'اسم المجلد', en: 'Folder Name' },
  noteTitle: { ar: 'عنوان الملاحظة', en: 'Note Title' },
  noteContent: { ar: 'المحتوى', en: 'Content' },
  search: { ar: 'بحث...', en: 'Search...' },
  searchPlaceholder: { ar: 'ابحث عن مجلد أو ملاحظة...', en: 'Search folders & notes...' },
  noData: { ar: 'لا يوجد محتوى بعد', en: 'No content yet' },
  noDataSub: { ar: 'أنشئ مجلداً أو ملاحظة للبدء', en: 'Create a folder or note to get started' },
  back: { ar: 'رجوع', en: 'Back' },
  rename: { ar: 'إعادة التسمية', en: 'Rename' },
  delete: { ar: 'حذف', en: 'Delete' },
  edit: { ar: 'تعديل', en: 'Edit' },
  save: { ar: 'حفظ', en: 'Save' },
  cancel: { ar: 'إلغاء', en: 'Cancel' },
  confirm: { ar: 'تأكيد', en: 'Confirm' },

  // Settings
  webhookUrl: { ar: 'رابط Webhook', en: 'Webhook URL' },
  reminderMinutes: { ar: 'دقائق التذكير', en: 'Reminder Minutes' },
  testWebhook: { ar: 'اختبار Webhook', en: 'Test Webhook' },
  saveSettings: { ar: 'حفظ الإعدادات', en: 'Save Settings' },
  adminOnly: { ar: 'للمسؤول فقط', en: 'Admin Only' },
  adminOnlyMsg: { ar: 'هذه الصفحة للمسؤول فقط', en: 'This page is for admin only' },

  // Dashboard
  totalTasks: { ar: 'إجمالي المهام', en: 'Total Tasks' },
  completed: { ar: 'منجز', en: 'Completed' },
  inProgress: { ar: 'قيد التنفيذ', en: 'In Progress' },
  overdue: { ar: 'متأخر', en: 'Overdue' },
  totalMembers: { ar: 'إجمالي الأعضاء', en: 'Total Members' },
  recentTasks: { ar: 'المهام الأخيرة', en: 'Recent Tasks' },
  quickStats: { ar: 'إحصائيات سريعة', en: 'Quick Stats' },
  mySpace: { ar: 'فضائي', en: 'My Space' },

  // Filters
  all: { ar: 'الكل', en: 'All' },
  filterAll: { ar: 'الكل', en: 'All' },
  filterTodo: { ar: 'قيد الانتظار', en: 'To Do' },
  filterInProgress: { ar: 'جارٍ', en: 'In Progress' },
  filterDone: { ar: 'منجز', en: 'Done' },

  // Misc
  loading: { ar: 'جارٍ التحميل...', en: 'Loading...' },
  error: { ar: 'خطأ', en: 'Error' },
  success: { ar: 'تم بنجاح', en: 'Success' },
  confirmDelete: { ar: 'هل أنت متأكد من الحذف؟', en: 'Are you sure you want to delete?' },
  yes: { ar: 'نعم', en: 'Yes' },
  no: { ar: 'لا', en: 'No' },
  enterName: { ar: 'أدخل الاسم', en: 'Enter name' },
  phoneFormat: { ar: 'رقم الهاتف يجب أن يبدأ بـ +', en: 'Phone must start with +' },
  reminderSent: { ar: 'تم إرسال التذكير', en: 'Reminder sent' },
  reminderFailed: { ar: 'فشل إرسال التذكير', en: 'Reminder failed' },
  webhookNotSet: { ar: 'لم يتم إعداد Webhook', en: 'Webhook not configured' },
  selectAssignees: { ar: 'اختر المكلفين', en: 'Select assignees' },
  noAssignees: { ar: 'لا يوجد مكلفون', en: 'No assignees' },
  deadline: { ar: 'الموعد النهائي', en: 'Deadline' },
  overdueBadge: { ar: 'متأخر', en: 'Overdue' },
  today: { ar: 'اليوم', en: 'Today' },
  hours: { ar: 'ساعات', en: 'Hours' },
  progress: { ar: 'التقدم', en: 'Progress' },
  writeNote: { ar: 'اكتب ملاحظة...', en: 'Write a note...' },
  spaceMembers: { ar: 'أعضاء الفضاء', en: 'Space Members' },
  myTasks: { ar: 'مهامي', en: 'My Tasks' },
  allTasks: { ar: 'جميع المهام', en: 'All Tasks' },
  welcomeBack: { ar: 'مرحباً بعودتك', en: 'Welcome back' },
  phoneHint: { ar: 'مثال: +201234567890', en: 'Example: +201234567890' },
};

export function t(key: string, lang: Lang): string {
  return translations[key]?.[lang] ?? key;
}
