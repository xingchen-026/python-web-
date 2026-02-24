from django.urls import path
from users import views

urlpatterns = [
    # 登录相关URL
    path('login/', views.Login.as_view(), name='login'),
    path('logout/', views.Logout.as_view(), name='logout'),
    
    # 添加用户URL
    path('add_user/', views.AddUserView.as_view(), name='add_user'),
    
    # 修改用户URL
    path('edit_user/', views.EditUserView.as_view(), name='edit_user'),
    
    # 删除用户URL
    path('delete_user/', views.DeleteUserView.as_view(), name='delete_user'),
    
    # 用户列表URL
    path('user_list/', views.UserListView.as_view(), name='user_list'),
    
    # 课题管理URL
    path('add_topic/', views.AddTopicView.as_view(), name='add_topic'),
    path('my_topics/', views.MyTopicsView.as_view(), name='my_topics'),
    path('topic_detail/<int:topic_id>/', views.TopicDetailView.as_view(), name='topic_detail'),
    path('edit_topic/<int:topic_id>/', views.EditTopicView.as_view(), name='edit_topic'),
    path('delete_topic/<int:topic_id>/', views.DeleteTopicView.as_view(), name='delete_topic'),
    
    # 学生管理URL
    # path('my_students/', views.MyStudentsView.as_view(), name='my_students'),
    path('assign_student/', views.AssignStudentView.as_view(), name='assign_student'),
    path('update_student_topic/', views.UpdateStudentTopicView.as_view(), name='update_student_topic'),
    path('remove_student/', views.RemoveStudentView.as_view(), name='remove_student'),
    path('check_selection/', views.CheckSelectionView.as_view(), name='check_selection'),
    
    # 论文管理URL
    path('upload_thesis/', views.UploadThesisView.as_view(), name='upload_thesis'),
    path('thesis_list/', views.ThesisListView.as_view(), name='thesis_list'),
    path('thesis_detail/<int:thesis_id>/', views.ThesisDetailView.as_view(), name='thesis_detail'),
    
    # 教师个人资料URL
    path('teacher_profile_new/', views.TeacherProfileNewView.as_view(), name='teacher_profile_new'),
    
    # 不同用户类型的首页URL
    path('dashboard/admin/', views.AdminIndex.as_view(), name='admin_index'),
    path('dashboard/teacher/', views.TeacherIndex.as_view(), name='teacher_index'),
    path('dashboard/student/', views.StudentIndex.as_view(), name='student_index'),
    
    # 学生个人资料URL
    path('student_profile/', views.StudentProfileView.as_view(), name='student_profile'),
    
    # 教师选择URL
    path('teacher_selection/', views.TeacherSelectionView.as_view(), name='teacher_selection'),
    
    # 我的指导教师URL
    path('my_teacher/', views.MyTeacherView.as_view(), name='my_teacher'),
    
    # 课题提交URL
    path('topic_submission/', views.TopicSubmissionView.as_view(), name='topic_submission'),
    path('my_topic/', views.MyTopicView.as_view(), name='my_topic'),
    path('cancel_topic/', views.CancelTopicView.as_view(), name='cancel_topic'),
]

