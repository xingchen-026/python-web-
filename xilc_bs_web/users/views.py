from django.shortcuts import render, redirect, reverse
from django.http import HttpResponse, JsonResponse
from django.contrib.auth import authenticate, login, logout
from django.views import View
from django.contrib.auth.decorators import login_required
from django.utils.decorators import method_decorator
from django.db import transaction

import openpyxl
import re
from .models import AuthUser, TeacherUsers, StudentUsers, Tesk, TeskStu, Thesis


class Login(View):
    """登录视图"""
    def get(self, request):
        """处理GET请求，返回登录页面"""
        return render(request, 'login.html')

    def post(self, request):
        """处理POST请求，验证用户身份并登录"""
        username = request.POST.get('username')
        password = request.POST.get('password')
        
        # 验证用户名和密码是否为空
        if not username or not password:
            return JsonResponse({"status": "error", "message": "用户名和密码不能为空"}, status=400)
        
        # 验证用户身份
        user = authenticate(request, username=username, password=password)
        if user is not None:
            # 登录用户
            login(request, user)
            # 根据用户类型跳转到不同的首页
            if user.is_superuser:
                return JsonResponse({"status": "success", "url": reverse('admin_index')})
            elif user.is_teacher:
                return JsonResponse({"status": "success", "url": reverse('teacher_index')})
            elif user.is_student:
                return JsonResponse({"status": "success", "url": reverse('student_index')})
        else:
            # 登录失败，返回错误信息
            return JsonResponse({"status": "error", "message": "用户名或密码错误"}, status=401)


class Logout(View):
    """登出视图"""
    def get(self, request):
        """处理GET请求，登出用户"""
        logout(request)
        return redirect(reverse('login'))

    def post(self, request):
        """处理POST请求，调用GET方法"""
        return self.get(request)


@method_decorator(login_required, name='dispatch')
class AdminIndex(View):
    """超级用户首页视图"""
    def get(self, request):
        """处理GET请求，返回超级用户首页"""
        if not request.user.is_superuser:
            return HttpResponse("无权限访问该页面", status=403)
        return render(request, 'admin/admin_index.html')

@method_decorator(login_required, name='dispatch')
class TeacherIndex(View):
    """老师首页视图"""
    def get(self, request):
        """处理GET请求，返回老师首页"""
        if not request.user.is_teacher:
            return HttpResponse("无权限访问该页面", status=403)
        
        try:
            # 获取当前教师的信息
            teacher = TeacherUsers.objects.get(user=request.user)
            
            # 获取教师的所有论文信息
            theses = Thesis.objects.filter(tesk_stu__teacher=teacher).select_related('tesk_stu', 'tesk_stu__student', 'tesk_stu__tesk')
            
            # 渲染老师首页，传递论文数据
            return render(request, 'teacher/teacher_index.html', {
                'theses': theses,
                'teacher': teacher,
                'status': '',
                'student_name': ''
            })
        except TeacherUsers.DoesNotExist:
            return HttpResponse("教师信息不存在", status=404)
        except Exception as e:
            return HttpResponse(f"获取首页数据失败：{str(e)}", status=500)

@method_decorator(login_required, name='dispatch')
class StudentIndex(View):
    """学生首页视图"""
    def get(self, request):
        """处理GET请求，返回学生首页"""
        if not request.user.is_student:
            return HttpResponse("无权限访问该页面", status=403)
        
        try:
            # 获取当前学生的详细信息
            student_user = StudentUsers.objects.get(user=request.user)
            
            # 获取学生的课题关联
            tesk_stu = TeskStu.objects.filter(student=student_user).first()
            
            # 获取论文状态
            thesis_status = None
            if tesk_stu:
                thesis = Thesis.objects.filter(tesk_stu=tesk_stu).first()
                if thesis:
                    thesis_status = thesis.status
            
            # 定义状态映射
            status_map = {
                'draft': '草稿',
                'submitted': '提交',
                'reviewed': '已审核',
                'reviewing': '审核中',
                'approved': '通过',
                'rejected': '拒绝',
                'revised': '修改',
                'completed': '完成'
            }
            
            # 获取中文状态
            thesis_status_cn = status_map.get(thesis_status, '未提交')
            
            # 渲染学生首页，传递学生数据和论文状态
            return render(request, 'student/student_index.html', {
                'student': student_user,
                'thesis_status': thesis_status_cn,
                'thesis_status_en': thesis_status
            })
        except StudentUsers.DoesNotExist:
            return HttpResponse("学生信息不存在", status=404)
        except Exception as e:
            # 如果获取论文状态失败，不影响页面展示
            return render(request, 'student/student_index.html')

@method_decorator(login_required, name='dispatch')
class StudentProfileView(View):
    """学生个人资料视图，支持静态展示和动态编辑切换"""
    
    def get(self, request):
        """处理GET请求，获取当前学生的详细资料"""
        # 验证用户是否为学生
        if not request.user.is_student:
            return HttpResponse("无权限访问该页面", status=403)
        
        try:
            # 获取当前学生的详细信息
            student_user = StudentUsers.objects.get(user=request.user)
            
            # 渲染学生个人资料页面，传递学生数据
            return render(request, 'student/student_profile.html', {
                'student': student_user
            })
        except StudentUsers.DoesNotExist:
            return HttpResponse("学生信息不存在", status=404)
        except Exception as e:
            return HttpResponse(f"获取个人资料失败：{str(e)}", status=500)
    
    def post(self, request):
        """处理POST请求，修改学生个人资料"""
        # 验证用户是否为学生
        if not request.user.is_student:
            return JsonResponse({'success': False, 'message': '无权限访问该功能'}, status=403)
        
        try:
            # 获取当前学生的详细信息
            student_user = StudentUsers.objects.get(user=request.user)
            auth_user = request.user
            
            # 获取表单数据
            user_name = request.POST.get('user_name', '')
            major = request.POST.get('major', '')
            
            # 表单验证
            if not user_name.strip():
                return JsonResponse({'success': False, 'message': '姓名不能为空'}, status=400)
            
            # 更新学生详细信息
            student_user.user_name = user_name
            student_user.major = major
            student_user.save()
            
            # 更新AuthUser表中的对应字段
            auth_user.user_name = user_name
            auth_user.save()
            
            # 重新获取更新后的学生信息
            student_user.refresh_from_db()
            
            # 返回成功响应，重定向到个人资料页面
            return render(request, 'student/student_profile.html', {
                'student': student_user
            })
        except StudentUsers.DoesNotExist:
            return JsonResponse({'success': False, 'message': '学生信息不存在'}, status=404)
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'修改个人资料失败：{str(e)}'}, status=500)

@method_decorator(login_required, name='dispatch')
class TeacherSelectionView(View):
    """教师选择视图，用于学生选择指导教师和课题"""
    
    def get(self, request):
        """处理GET请求，获取教师和课题列表"""
        # 验证用户是否为学生
        if not request.user.is_student:
            return HttpResponse("无权限访问该页面", status=403)
        
        try:
            # 获取当前学生的详细信息
            student_user = StudentUsers.objects.get(user=request.user)
            
            # 查询所有教师及其课题
            # 关联查询teacher_users表与tesk表
            teachers = TeacherUsers.objects.all()
            teacher_topics = []
            for teacher in teachers:
                # 获取该教师的所有课题
                topics = Tesk.objects.filter(teacher=teacher)
                if topics.exists():
                    teacher_topics.append({
                        'teacher': teacher,
                        'topics': topics
                    })
            
            # 渲染教师选择页面，传递教师和课题数据
            return render(request, 'student/teacher_selection.html', {
                'student': student_user,
                'teacher_topics': teacher_topics
            })
        except StudentUsers.DoesNotExist:
            return HttpResponse("学生信息不存在", status=404)
        except Exception as e:
            return HttpResponse(f"获取教师列表失败：{str(e)}", status=500)
    
    def post(self, request):
        """处理POST请求，保存学生选择的教师和课题"""
        # 验证用户是否为学生
        if not request.user.is_student:
            return JsonResponse({'success': False, 'message': '无权限访问该功能'}, status=403)
        
        try:
            # 获取当前学生的详细信息
            student_user = StudentUsers.objects.get(user=request.user)
            
            # 获取表单数据
            topic_id = request.POST.get('topic_id')
            
            # 表单验证
            if not topic_id:
                return JsonResponse({'success': False, 'message': '请选择一个课题'}, status=400)
            
            # 获取课题信息
            topic = Tesk.objects.get(tesk_id=topic_id)
            
            # 检查该课题是否已达到最大学生数
            if topic.current_students >= topic.max_students:
                return JsonResponse({'success': False, 'message': '该课题已达到最大学生数'}, status=400)
            
            # 检查学生是否已选择过课题
            existing_selection = TeskStu.objects.filter(student=student_user).exists()
            if existing_selection:
                return JsonResponse({'success': False, 'message': '您已选择过课题，无法重复选择'}, status=400)
            
            # 开启事务，保存学生选择
            with transaction.atomic():
                # 创建学生课题关联
                TeskStu.objects.create(
                    tesk=topic,
                    teacher=topic.teacher,
                    student=student_user,
                    tesk_name=topic.tesk_name,
                    is_completed=False
                )
                
                # 更新课题的当前学生数
                topic.current_students += 1
                topic.save()
            
            # 选择成功后重定向到学生首页
            return redirect('student_index')
        except StudentUsers.DoesNotExist:
            return JsonResponse({'success': False, 'message': '学生信息不存在'}, status=404)
        except Tesk.DoesNotExist:
            return JsonResponse({'success': False, 'message': '课题不存在'}, status=404)
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'课题选择失败：{str(e)}'}, status=500)


@method_decorator(login_required, name='dispatch')
class CheckSelectionView(View):
    """检查学生是否已经选择了课题的视图"""
    
    def get(self, request):
        """处理GET请求，检查学生是否已经选择了课题"""
        # 验证用户是否为学生
        if not request.user.is_student:
            return JsonResponse({'success': False, 'message': '无权限访问该功能'}, status=403)
        
        try:
            # 获取当前学生的详细信息
            student_user = StudentUsers.objects.get(user=request.user)
            
            # 查询学生是否已经选择了课题
            has_selection = TeskStu.objects.filter(student=student_user).exists()
            
            # 返回结果
            return JsonResponse({'success': True, 'has_selection': has_selection}, status=200)
        except StudentUsers.DoesNotExist:
            return JsonResponse({'success': False, 'message': '学生信息不存在'}, status=404)
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'检查课题选择状态失败：{str(e)}'}, status=500)


@method_decorator(login_required, name='dispatch')
class MyTeacherView(View):
    """我的指导教师视图，用于学生查看所选课题对应的教师信息"""
    
    def get(self, request):
        """处理GET请求，获取当前学生所选课题对应的教师信息"""
        # 验证用户是否为学生
        if not request.user.is_student:
            return HttpResponse("无权限访问该页面", status=403)
        
        try:
            # 获取当前学生的详细信息
            student_user = StudentUsers.objects.get(user=request.user)
            
            # 查询学生已选课题
            tesk_stu = TeskStu.objects.filter(student=student_user).first()
            
            if not tesk_stu:
                # 学生未选择课题，返回提示信息
                return render(request, 'student/my_teacher.html', {
                    'student': student_user,
                    'has_teacher': False
                })
            
            # 获取教师信息和申请状态
            teacher = tesk_stu.teacher
            is_approved = tesk_stu.is_approved
            
            # 渲染教师信息页面，传递教师数据和申请状态
            return render(request, 'student/my_teacher.html', {
                'student': student_user,
                'has_teacher': True,
                'teacher': teacher,
                'is_approved': is_approved
            })
        except StudentUsers.DoesNotExist:
            return HttpResponse("学生信息不存在", status=404)
        except Exception as e:
            return HttpResponse(f"获取教师信息失败：{str(e)}", status=500)


@method_decorator(login_required, name='dispatch')
class AddUserView(View):
    """管理员添加学生或教师视图"""
    
    def get(self, request):
        """处理GET请求，返回添加用户页面"""
        if not (request.user.is_superuser or request.user.is_staff):
            return HttpResponse("无权限访问该页面", status=403)
        # 根据用户类型选择模板
        template_name = 'teacher/add_user.html' if request.user.is_teacher else 'admin/add_user.html'
        return render(request, template_name)
    
    def post(self, request):
        """处理POST请求，添加用户"""
        if not (request.user.is_superuser or request.user.is_staff):
            return JsonResponse({'success': False, 'message': '无权限访问该页面'}, status=403)
        
        try:
            role = request.POST.get('role')  # 'teacher' 或 'student'
            if role not in ['teacher', 'student']:
                return JsonResponse({'success': False, 'message': '无效的角色选择'}, status=400)
            
            data_entry_method = request.POST.get('data_entry_method')  # 'manual' 或 'excel'
            if data_entry_method not in ['manual', 'excel']:
                return JsonResponse({'success': False, 'message': '无效的数据录入方式'}, status=400)
            
            if data_entry_method == 'manual':
                # 手动输入方式
                return self._handle_manual_entry(request, role)
            else:
                # Excel批量导入方式
                return self._handle_excel_import(request, role)
        
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'处理请求失败：{str(e)}'}, status=500)
    
    @transaction.atomic
    def _handle_manual_entry(self, request, role):
        """处理手动输入方式"""
        # 获取表单数据
        user_name = request.POST.get('user_name')
        id_field = request.POST.get('teach_id' if role == 'teacher' else 'stud_id')
        title = request.POST.get('title', '')
        is_staff = request.POST.get('is_staff', False)
        
        # 表单验证
        if not user_name or not id_field:
            return JsonResponse({'success': False, 'message': '用户名和ID是必填项'}, status=400)
        
        # 转换is_staff为布尔值
        is_staff_bool = is_staff.lower() == 'true' if isinstance(is_staff, str) else bool(is_staff)
        
        try:
            # 在auth_user表中创建登录账号
            auth_user = AuthUser.objects.create_user(
                user_name=id_field,  # 用户名=teacher_id/student_id
                password=id_field,   # 初始密码=teacher_id/student_id
                is_teacher=(role == 'teacher'),
                is_student=(role == 'student'),
                is_staff=is_staff_bool
            )
            
            # 在对应的详细信息表中创建记录
            if role == 'teacher':
                TeacherUsers.objects.create(
                    user=auth_user,
                    teach_id=id_field,
                    user_name=user_name,
                    password=id_field,
                    title=title
                )
            else:
                StudentUsers.objects.create(
                    user=auth_user,
                    stud_id=id_field,
                    user_name=user_name,
                    password=id_field
                )
            
            return JsonResponse({'success': True, 'message': '用户添加成功', 'redirect_url': reverse('admin_index')})
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'创建用户失败：{str(e)}'}, status=500)
    
    @transaction.atomic
    def _handle_excel_import(self, request, role):
        """处理Excel批量导入方式"""
        # 检查是否有文件上传
        if 'excel_file' not in request.FILES:
            return JsonResponse({'success': False, 'message': '未选择文件'}, status=400)
        
        excel_file = request.FILES['excel_file']
        
        # 验证文件类型
        if not excel_file.name.endswith('.xlsx'):
            return JsonResponse({'success': False, 'message': '只支持.xlsx格式的Excel文件'}, status=400)
        
        # 验证文件大小（限制为10MB）
        if excel_file.size > 10 * 1024 * 1024:
            return JsonResponse({'success': False, 'message': '文件大小不能超过10MB'}, status=400)
        
        try:
            # 解析Excel文件
            workbook = openpyxl.load_workbook(excel_file)
            sheet = workbook.active
            
            # 获取表头
            headers = [cell.value for cell in sheet[1]]
            
            # 根据用户类型设置不同的表头和处理逻辑
            if role == 'teacher':
                # 教师用户的预期表头
                expected_headers = ['ID', '用户名', '邮箱', '手机号', '职称', '是否为管理员']
                if headers != expected_headers:
                    return JsonResponse({'success': False, 'message': f'教师Excel表头不符合要求，预期表头：{','.join(expected_headers)}'}, status=400)
            else:
                # 学生用户的预期表头
                expected_headers = ['ID', '用户名']
                if headers != expected_headers:
                    return JsonResponse({'success': False, 'message': f'学生Excel表头不符合要求，预期表头：{','.join(expected_headers)}'}, status=400)
            
            # 处理每一行数据
            success_count = 0
            error_count = 0
            error_messages = []
            
            for row_num, row in enumerate(sheet.iter_rows(min_row=2, values_only=True), start=2):
                try:
                    if role == 'teacher':
                        # 处理教师数据
                        id_field, user_name, email, phone, title, is_staff = row
                        
                        # 跳过空行
                        if not id_field or not user_name:
                            continue
                        
                        # 将id_field转换为字符串类型
                        id_str = str(id_field)
                        
                        # 转换is_staff为布尔值
                        is_staff_bool = is_staff.lower() == 'true' if isinstance(is_staff, str) else bool(is_staff)
                        
                        # 创建用户
                        auth_user = AuthUser.objects.create_user(
                            user_name=id_str,
                            password=id_str,
                            is_teacher=True,
                            is_student=False,
                            is_staff=is_staff_bool
                        )
                        
                        # 创建教师用户记录
                        TeacherUsers.objects.create(
                            user=auth_user,
                            teach_id=id_field,
                            user_name=user_name,
                            password=id_str,
                            email=email or '',
                            phone=phone or '',
                            title=title or ''
                        )
                    else:
                        # 处理学生数据
                        id_field, user_name = row
                        
                        # 跳过空行
                        if not id_field or not user_name:
                            continue
                        
                        # 将id_field转换为字符串类型
                        id_str = str(id_field)
                        
                        # 创建用户
                        auth_user = AuthUser.objects.create_user(
                            user_name=id_str,
                            password=id_str,
                            is_teacher=False,
                            is_student=True
                        )
                        
                        # 创建学生用户记录
                        StudentUsers.objects.create(
                            user=auth_user,
                            stud_id=id_field,
                            user_name=user_name,
                            password=id_str
                        )
                    
                    success_count += 1
                except Exception as e:
                    error_count += 1
                    error_messages.append(f"行{row_num}：{str(e)}")
            
            # 返回结果
            result = {
                'success': True,
                'message': '文件导入完成',
                'success_count': success_count,
                'error_count': error_count,
                'error_messages': error_messages
            }
            
            return JsonResponse(result)
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'解析Excel文件失败：{str(e)}'}, status=500)


@method_decorator(login_required, name='dispatch')
class UserListView(View):
    """用户列表视图，用于查询和显示用户信息"""
    def get(self, request):
        """处理GET请求，返回用户列表页面"""
        if not (request.user.is_superuser or request.user.is_staff):
            return HttpResponse("无权限访问该页面", status=403)
        # 根据用户类型选择模板
        template_name = 'teacher/user_list.html' if request.user.is_teacher else 'admin/user_list.html'
        return render(request, template_name)
    
    def post(self, request):
        """处理POST请求，根据用户类型和专业查询用户信息"""
        if not (request.user.is_superuser or request.user.is_staff):
            return JsonResponse({'success': False, 'message': '无权限访问该功能'}, status=403)
        
        try:
            # 获取查询参数
            user_type = request.POST.get('user_type')  # 'teacher' 或 'student'
            major = request.POST.get('major', '')
            
            # 动态获取对应表的专业列表
            if user_type == 'teacher':
                # 获取教师表的所有专业
                majors = TeacherUsers.objects.values_list('major', flat=True).distinct()
            else:
                # 获取学生表的所有专业
                majors = StudentUsers.objects.values_list('major', flat=True).distinct()
            
            # 查询符合条件的用户
            users = []
            if user_type == 'teacher':
                queryset = TeacherUsers.objects.all()
                if major:
                    queryset = queryset.filter(major=major)
                users = list(queryset.values('teach_id', 'user_name', 'email', 'phone', 'major'))
            else:
                # 获取毕业状态筛选条件
                is_graduated = request.POST.get('is_graduated')
                queryset = StudentUsers.objects.all()
                if major:
                    queryset = queryset.filter(major=major)
                if is_graduated is not None:
                    # 转换为布尔值
                    is_graduated_bool = is_graduated.lower() == 'true'
                    queryset = queryset.filter(is_graduated=is_graduated_bool)
                users = list(queryset.values('stud_id', 'user_name', 'email', 'phone', 'major', 'is_graduated'))
            
            return JsonResponse({
                'success': True,
                'users': users,
                'majors': list(majors)
            })
        except Exception as e:
            return JsonResponse({'success': False, 'message': str(e)}, status=500)


@method_decorator(login_required, name='dispatch')
class EditUserView(View):
    """用户信息修改视图，用于查找和修改用户信息"""
    def get(self, request):
        """处理GET请求，返回用户修改页面"""
        if not (request.user.is_superuser or request.user.is_staff):
            return HttpResponse("无权限访问该页面", status=403)
        # 根据用户类型选择模板
        template_name = 'admin/edit_user.html'
        return render(request, template_name)
    
    def post(self, request):
        """处理POST请求，实现查找用户和修改用户信息功能"""
        if not (request.user.is_superuser or request.user.is_staff):
            return JsonResponse({'success': False, 'message': '无权限访问该功能'}, status=403)
        
        try:
            # 获取操作类型
            action = request.POST.get('action')
            
            if action == 'find':
                # 查找用户
                return self._find_user(request)
            elif action == 'update':
                # 修改用户信息
                return self._update_user(request)
            else:
                return JsonResponse({'success': False, 'message': '无效的操作类型'}, status=400)
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'处理请求失败：{str(e)}'}, status=500)
    
    def _find_user(self, request):
        """查找用户信息"""
        try:
            # 获取查询参数
            user_type = request.POST.get('user_type')
            id_field = request.POST.get('id_field')
            
            # 参数验证
            if not user_type or not id_field:
                return JsonResponse({'success': False, 'message': '用户类型和ID不能为空'}, status=400)
            
            if user_type not in ['teacher', 'student']:
                return JsonResponse({'success': False, 'message': '无效的用户类型'}, status=400)
            
            # 查询用户
            if user_type == 'teacher':
                # 查询教师用户
                try:
                    user = TeacherUsers.objects.get(teach_id=id_field)
                except TeacherUsers.DoesNotExist:
                    return JsonResponse({'success': False, 'message': '未找到该教师用户'}, status=404)
                
                # 构造返回数据
                user_data = {
                    'user_type': 'teacher',
                    'id': user.teach_id,
                    'user_name': user.user_name,
                    'password': user.password,
                    'email': user.email,
                    'phone': user.phone,
                    'major': user.major,
                    'title': user.title
                }
            else:
                # 查询学生用户
                try:
                    user = StudentUsers.objects.get(stud_id=id_field)
                except StudentUsers.DoesNotExist:
                    return JsonResponse({'success': False, 'message': '未找到该学生用户'}, status=404)
                
                # 构造返回数据
                user_data = {
                    'user_type': 'student',
                    'id': user.stud_id,
                    'user_name': user.user_name,
                    'password': user.password,
                    'email': user.email,
                    'phone': user.phone,
                    'major': user.major
                }
            
            return JsonResponse({'success': True, 'user': user_data})
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'查找用户失败：{str(e)}'}, status=500)
    
    @transaction.atomic
    def _update_user(self, request):
        """修改用户信息"""
        try:
            # 获取修改参数
            user_type = request.POST.get('user_type')
            old_id = request.POST.get('id')
            new_id = request.POST.get('id_field')
            user_name = request.POST.get('user_name')
            password = request.POST.get('password')
            email = request.POST.get('email', '')
            phone = request.POST.get('phone', '')
            major = request.POST.get('major', '')
            title = request.POST.get('title', '')
            is_graduated = request.POST.get('is_graduated')
            
            # 参数验证
            if not user_type or not old_id or not new_id or not user_name or not password:
                return JsonResponse({'success': False, 'message': '用户类型、ID、新用户ID、用户名和密码不能为空'}, status=400)
            
            if user_type not in ['teacher', 'student']:
                return JsonResponse({'success': False, 'message': '无效的用户类型'}, status=400)
            
            # 邮箱验证（如果提供）
            if email:
                try:
                    validate_email(email)
                except ValidationError:
                    return JsonResponse({'success': False, 'message': '邮箱格式无效'}, status=400)
            
            # 手机号验证（如果提供）
            if phone and len(phone) != 11:
                return JsonResponse({'success': False, 'message': '手机号格式无效'}, status=400)
            
            # 修改用户信息
            if user_type == 'teacher':
                # 修改教师用户
                try:
                    user = TeacherUsers.objects.get(teach_id=old_id)
                except TeacherUsers.DoesNotExist:
                    return JsonResponse({'success': False, 'message': '未找到该教师用户'}, status=404)
                
                # 检查新ID是否已存在
                if new_id != old_id:
                    if TeacherUsers.objects.filter(teach_id=new_id).exists():
                        return JsonResponse({'success': False, 'message': '该教师ID已存在'}, status=400)
                
                # 更新教师详细信息
                user.teach_id = new_id
                user.user_name = user_name
                user.password = password
                user.email = email
                user.phone = phone
                user.major = major
                user.title = title
                user.save()
                
                # 更新认证用户信息
                auth_user = user.user
                auth_user.user_name = new_id
                auth_user.set_password(password)
                auth_user.save()
            else:
                # 修改学生用户
                try:
                    user = StudentUsers.objects.get(stud_id=old_id)
                except StudentUsers.DoesNotExist:
                    return JsonResponse({'success': False, 'message': '未找到该学生用户'}, status=404)
                
                # 检查新ID是否已存在
                if new_id != old_id:
                    if StudentUsers.objects.filter(stud_id=new_id).exists():
                        return JsonResponse({'success': False, 'message': '该学生ID已存在'}, status=400)
                
                # 更新学生详细信息
                user.stud_id = new_id
                user.user_name = user_name
                user.password = password
                user.email = email
                user.phone = phone
                user.major = major
                if is_graduated is not None:
                    user.is_graduated = is_graduated.lower() == 'true'
                user.save()
                
                # 更新认证用户信息
                auth_user = user.user
                auth_user.user_name = new_id
                auth_user.set_password(password)
                auth_user.save()
            
            return JsonResponse({'success': True, 'message': '用户信息修改成功'})
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'修改用户失败：{str(e)}'}, status=500)


@method_decorator(login_required, name='dispatch')
class DeleteUserView(View):
    """用户删除视图，用于删除用户"""
    def get(self, request):
        """处理GET请求，返回删除用户页面"""
        if not (request.user.is_superuser or request.user.is_staff):
            return HttpResponse("无权限访问该页面", status=403)
        # 根据用户类型选择模板
        template_name ='admin/delete_user.html'
        return render(request, template_name)
    
    def post(self, request):
        """处理POST请求，实现删除用户功能"""
        if not (request.user.is_superuser or request.user.is_staff):
            return JsonResponse({'success': False, 'message': '无权限访问该功能'}, status=403)
        
        try:
            # 获取操作类型
            action = request.POST.get('action')
            
            if action == 'find':
                # 查找用户
                return self._find_user(request)
            elif action == 'get_users_by_major':
                # 根据专业获取用户列表
                return self._get_users_by_major(request)
            elif action == 'delete_single':
                # 删除单一用户
                return self._delete_single_user(request)
            elif action == 'delete_multiple':
                # 批量删除用户
                return self._delete_multiple_users(request)
            else:
                return JsonResponse({'success': False, 'message': '无效的操作类型'}, status=400)
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'处理请求失败：{str(e)}'}, status=500)
    
    def _find_user(self, request):
        """查找单一用户信息"""
        try:
            # 获取查询参数
            user_type = request.POST.get('user_type')
            id_field = request.POST.get('id_field')
            
            # 参数验证
            if not user_type or not id_field:
                return JsonResponse({'success': False, 'message': '用户类型和ID不能为空'}, status=400)
            
            if user_type not in ['teacher', 'student']:
                return JsonResponse({'success': False, 'message': '无效的用户类型'}, status=400)
            
            # 查询用户
            if user_type == 'teacher':
                # 查询教师用户
                try:
                    user = TeacherUsers.objects.get(teach_id=id_field)
                except TeacherUsers.DoesNotExist:
                    return JsonResponse({'success': False, 'message': '未找到该教师用户'}, status=404)
                
                # 构造返回数据
                user_data = {
                    'user_type': 'teacher',
                    'id': user.teach_id,
                    'user_name': user.user_name,
                    'email': user.email,
                    'phone': user.phone,
                    'major': user.major,
                    'title': user.title
                }
            else:
                # 查询学生用户
                try:
                    user = StudentUsers.objects.get(stud_id=id_field)
                except StudentUsers.DoesNotExist:
                    return JsonResponse({'success': False, 'message': '未找到该学生用户'}, status=404)
                
                # 构造返回数据
                user_data = {
                    'user_type': 'student',
                    'id': user.stud_id,
                    'user_name': user.user_name,
                    'email': user.email,
                    'phone': user.phone,
                    'major': user.major,
                    'is_graduated': user.is_graduated
                }
            
            return JsonResponse({'success': True, 'user': user_data})
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'查找用户失败：{str(e)}'}, status=500)
    
    def _get_users_by_major(self, request):
        """根据专业获取用户列表"""
        try:
            # 获取查询参数
            user_type = request.POST.get('user_type')
            major = request.POST.get('major')
            
            # 参数验证
            if not user_type:
                return JsonResponse({'success': False, 'message': '用户类型不能为空'}, status=400)
            
            if user_type not in ['teacher', 'student']:
                return JsonResponse({'success': False, 'message': '无效的用户类型'}, status=400)
            
            # 查询用户列表
            if user_type == 'teacher':
                queryset = TeacherUsers.objects.all()
                if major:
                    queryset = queryset.filter(major=major)
                users = list(queryset.values('teach_id', 'user_name', 'email', 'phone', 'major'))
                # 添加用户类型和构造统一ID字段
                for user in users:
                    user['user_type'] = 'teacher'
                    user['id'] = user['teach_id']
            else:
                # 获取毕业状态筛选条件
                is_graduated = request.POST.get('is_graduated')
                queryset = StudentUsers.objects.all()
                if major:
                    queryset = queryset.filter(major=major)
                if is_graduated is not None:
                    # 转换为布尔值
                    is_graduated_bool = is_graduated.lower() == 'true'
                    queryset = queryset.filter(is_graduated=is_graduated_bool)
                users = list(queryset.values('stud_id', 'user_name', 'email', 'phone', 'major', 'is_graduated'))
                # 添加用户类型和构造统一ID字段
                for user in users:
                    user['user_type'] = 'student'
                    user['id'] = user['stud_id']
            
            # 获取专业列表
            if user_type == 'teacher':
                majors = TeacherUsers.objects.values_list('major', flat=True).distinct()
            else:
                majors = StudentUsers.objects.values_list('major', flat=True).distinct()
            
            return JsonResponse({
                'success': True,
                'users': users,
                'majors': list(majors)
            })
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'获取用户列表失败：{str(e)}'}, status=500)
    
    @transaction.atomic
    def _delete_single_user(self, request):
        """删除单一用户"""
        try:
            # 获取删除参数
            user_type = request.POST.get('user_type')
            id_field = request.POST.get('id')
            
            # 参数验证
            if not user_type or not id_field:
                return JsonResponse({'success': False, 'message': '用户类型和ID不能为空'}, status=400)
            
            if user_type not in ['teacher', 'student']:
                return JsonResponse({'success': False, 'message': '无效的用户类型'}, status=400)
            
            # 执行删除操作
            if user_type == 'teacher':
                # 删除教师用户
                try:
                    user = TeacherUsers.objects.get(teach_id=id_field)
                    # 获取关联的认证用户
                    auth_user = user.user
                    # 删除教师信息
                    user.delete()
                    # 删除认证用户
                    auth_user.delete()
                except TeacherUsers.DoesNotExist:
                    return JsonResponse({'success': False, 'message': '未找到该教师用户'}, status=404)
            else:
                # 删除学生用户
                try:
                    user = StudentUsers.objects.get(stud_id=id_field)
                    # 获取关联的认证用户
                    auth_user = user.user
                    # 删除学生信息
                    user.delete()
                    # 删除认证用户
                    auth_user.delete()
                except StudentUsers.DoesNotExist:
                    return JsonResponse({'success': False, 'message': '未找到该学生用户'}, status=404)
            
            return JsonResponse({'success': True, 'message': '用户删除成功'})
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'删除用户失败：{str(e)}'}, status=500)
    
    @transaction.atomic
    def _delete_multiple_users(self, request):
        """批量删除用户"""
        try:
            # 获取删除参数
            user_type = request.POST.get('user_type')
            user_ids = request.POST.getlist('user_ids[]')
            
            # 参数验证
            if not user_type or not user_ids or len(user_ids) == 0:
                return JsonResponse({'success': False, 'message': '用户类型和用户ID列表不能为空'}, status=400)
            
            if user_type not in ['teacher', 'student']:
                return JsonResponse({'success': False, 'message': '无效的用户类型'}, status=400)
            
            # 执行批量删除操作
            if user_type == 'teacher':
                # 删除教师用户
                deleted_count = 0
                for user_id in user_ids:
                    try:
                        user = TeacherUsers.objects.get(teach_id=user_id)
                        # 获取关联的认证用户
                        auth_user = user.user
                        # 删除教师信息
                        user.delete()
                        # 删除认证用户
                        auth_user.delete()
                        deleted_count += 1
                    except TeacherUsers.DoesNotExist:
                        continue
            else:
                # 删除学生用户
                deleted_count = 0
                for user_id in user_ids:
                    try:
                        user = StudentUsers.objects.get(stud_id=user_id)
                        # 获取关联的认证用户
                        auth_user = user.user
                        # 删除学生信息
                        user.delete()
                        # 删除认证用户
                        auth_user.delete()
                        deleted_count += 1
                    except StudentUsers.DoesNotExist:
                        continue
            
            return JsonResponse({'success': True, 'message': f'成功删除 {deleted_count} 个用户'}, status=200)
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'批量删除用户失败：{str(e)}'}, status=500)


@method_decorator(login_required, name='dispatch')
class AddTopicView(View):
    """课题添加视图，用于教师创建新课题"""
    
    def get(self, request):
        """处理GET请求，返回添加课题的表单页面"""
        # 验证用户是否为教师
        if not request.user.is_teacher:
            return HttpResponse("无权限访问该页面", status=403)
        return render(request, 'teacher/add_topic.html')
    
    def post(self, request):
        """处理POST请求，实现课题添加功能"""
        # 验证用户是否为教师
        if not request.user.is_teacher:
            return JsonResponse({'success': False, 'message': '无权限访问该功能'}, status=403)
        
        try:
            # 获取当前教师信息
            teacher_user = TeacherUsers.objects.get(user=request.user)
            
            # 获取表单中的课题数据（支持多个课题）
            topics = []
            i = 0
            while True:
                topic_name = request.POST.get(f'topics[{i}][name]')
                max_students = request.POST.get(f'topics[{i}][max_students]')
                
                # 如果没有更多课题，退出循环
                if not topic_name:
                    break
                
                # 参数验证
                if not topic_name.strip():
                    return JsonResponse({'success': False, 'message': f'第{i+1}个课题名称不能为空'}, status=400)
                
                try:
                    max_students = int(max_students)
                    if max_students <= 0:
                        return JsonResponse({'success': False, 'message': f'第{i+1}个课题的最大带课人数必须为正数'}, status=400)
                except (ValueError, TypeError):
                    return JsonResponse({'success': False, 'message': f'第{i+1}个课题的最大带课人数必须为有效数字'}, status=400)
                
                topics.append({
                    'name': topic_name.strip(),
                    'max_students': max_students
                })
                i += 1
            
            # 确保至少有一个课题
            if not topics:
                return JsonResponse({'success': False, 'message': '请至少添加一个课题'}, status=400)
            
            # 开启事务，批量创建课题
            with transaction.atomic():
                for topic in topics:
                    Tesk.objects.create(
                        teacher=teacher_user,
                        teacher_name=teacher_user.user_name,
                        tesk_name=topic['name'],
                        max_students=topic['max_students'],
                        current_students=0,
                        is_finished=False
                    )
            
            return JsonResponse({'success': True, 'message': f'成功添加{len(topics)}个课题', 'redirect_url': reverse('teacher_index')})
        except TeacherUsers.DoesNotExist:
            return JsonResponse({'success': False, 'message': '教师信息不存在'}, status=404)
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'课题添加失败：{str(e)}'}, status=500)


@method_decorator(login_required, name='dispatch')
class MyTopicsView(View):
    """课题列表视图，用于展示当前教师的所有课题"""
    
    def get(self, request):
        """处理GET请求，返回课题列表页面"""
        # 验证用户是否为教师
        if not request.user.is_teacher:
            return HttpResponse("无权限访问该页面", status=403)
        
        try:
            # 获取当前教师信息
            teacher_user = TeacherUsers.objects.get(user=request.user)
            
            # 获取筛选参数
            is_finished = request.GET.get('is_finished')
            
            # 查询当前教师创建的课题
            topics = Tesk.objects.filter(teacher=teacher_user)
            
            # 根据筛选参数过滤课题
            if is_finished is not None:
                if is_finished.lower() == 'true':
                    topics = topics.filter(is_finished=True)
                elif is_finished.lower() == 'false':
                    topics = topics.filter(is_finished=False)
            
            # 按课题ID倒序排序
            topics = topics.order_by('-tesk_id')
            
            # 返回课题列表页面，携带课题数据和筛选参数
            return render(request, 'teacher/my_topics.html', {
                'topics': topics,
                'is_finished': is_finished
            })
        except TeacherUsers.DoesNotExist:
            return HttpResponse("教师信息不存在", status=404)
        except Exception as e:
            return HttpResponse(f"获取课题列表失败：{str(e)}", status=500)


@method_decorator(login_required, name='dispatch')
class TopicDetailView(View):
    """课题详情视图，用于展示课题详情和学生列表"""
    
    def get(self, request, topic_id):
        """处理GET请求，返回课题详情页面"""
        # 验证用户是否为教师
        if not request.user.is_teacher:
            return HttpResponse("无权限访问该页面", status=403)
        
        try:
            # 获取当前教师信息
            teacher_user = TeacherUsers.objects.get(user=request.user)
            
            # 查询课题详情，确保只能查看自己的课题
            topic = Tesk.objects.get(tesk_id=topic_id, teacher=teacher_user)
            
            # 查询选择该课题的学生列表
            students = TeskStu.objects.filter(tesk=topic).select_related('student')
            
            # 返回课题详情页面，携带课题和学生数据
            return render(request, 'teacher/topic_detail.html', {'topic': topic, 'students': students})
        except TeacherUsers.DoesNotExist:
            return HttpResponse("教师信息不存在", status=404)
        except Tesk.DoesNotExist:
            return HttpResponse("课题不存在或无权限查看", status=404)
        except Exception as e:
            return HttpResponse(f"获取课题详情失败：{str(e)}", status=500)


@method_decorator(login_required, name='dispatch')
class EditTopicView(View):
    """课题修改视图，用于更新课题信息"""
    
    def get(self, request, topic_id):
        """处理GET请求，返回课题修改页面"""
        # 验证用户是否为教师
        if not request.user.is_teacher:
            return HttpResponse("无权限访问该页面", status=403)
        
        try:
            # 获取当前教师信息
            teacher_user = TeacherUsers.objects.get(user=request.user)
            
            # 查询课题详情，确保只能修改自己的课题
            topic = Tesk.objects.get(tesk_id=topic_id, teacher=teacher_user)
            
            # 返回课题修改页面，携带课题数据
            return render(request, 'teacher/edit_topic.html', {'topic': topic})
        except TeacherUsers.DoesNotExist:
            return HttpResponse("教师信息不存在", status=404)
        except Tesk.DoesNotExist:
            return HttpResponse("课题不存在或无权限修改", status=404)
        except Exception as e:
            return HttpResponse(f"获取课题详情失败：{str(e)}", status=500)
    
    def post(self, request, topic_id):
        """处理POST请求，实现课题修改功能"""
        # 验证用户是否为教师
        if not request.user.is_teacher:
            return JsonResponse({'success': False, 'message': '无权限访问该功能'}, status=403)
        
        try:
            # 获取当前教师信息
            teacher_user = TeacherUsers.objects.get(user=request.user)
            
            # 查询课题，确保只能修改自己的课题
            topic = Tesk.objects.get(tesk_id=topic_id, teacher=teacher_user)
            
            # 获取表单数据
            topic_name = request.POST.get('topic_name').strip()
            max_students = request.POST.get('max_students')
            is_finished = request.POST.get('is_finished')
            
            # 参数验证
            if not topic_name:
                return JsonResponse({'success': False, 'message': '课题名称不能为空'}, status=400)
            
            try:
                max_students = int(max_students)
                if max_students <= 0:
                    return JsonResponse({'success': False, 'message': '最大带课人数必须为正数'}, status=400)
                # 检查最大带课人数是否小于已带人数
                if max_students < topic.current_students:
                    return JsonResponse({'success': False, 'message': f'最大带课人数不能小于已带人数（{topic.current_students}）'}, status=400)
            except (ValueError, TypeError):
                return JsonResponse({'success': False, 'message': '最大带课人数必须为有效数字'}, status=400)
            
            # 处理is_finished字段
            is_finished_bool = False
            if is_finished:
                is_finished_bool = is_finished.lower() == 'true'
            
            # 开启事务，更新课题信息
            with transaction.atomic():
                # 更新课题信息
                topic.tesk_name = topic_name
                topic.max_students = max_students
                topic.is_finished = is_finished_bool
                topic.save()
            
            return JsonResponse({'success': True, 'message': '课题修改成功', 'redirect_url': reverse('topic_detail', args=[topic.tesk_id])})
        except TeacherUsers.DoesNotExist:
            return JsonResponse({'success': False, 'message': '教师信息不存在'}, status=404)
        except Tesk.DoesNotExist:
            return JsonResponse({'success': False, 'message': '课题不存在或无权限修改'}, status=404)
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'修改课题失败：{str(e)}'}, status=500)


@method_decorator(login_required, name='dispatch')
class DeleteTopicView(View):
    """课题删除视图，用于删除课题"""
    
    def post(self, request, topic_id):
        """处理POST请求，实现课题删除功能"""
        # 验证用户是否为教师
        if not request.user.is_teacher:
            return JsonResponse({'success': False, 'message': '无权限访问该功能'}, status=403)
        
        try:
            # 获取当前教师信息
            teacher_user = TeacherUsers.objects.get(user=request.user)
            
            # 查询课题，确保只能删除自己的课题
            topic = Tesk.objects.get(tesk_id=topic_id, teacher=teacher_user)
            
            # 检查是否有学生选择该课题
            student_count = TeskStu.objects.filter(tesk=topic).count()
            if student_count > 0:
                return JsonResponse({'success': False, 'message': f'该课题已有{student_count}名学生选择，无法删除'}, status=400)
            
            # 开启事务，删除课题
            with transaction.atomic():
                # 删除课题
                topic.delete()
                # 可以在这里添加删除日志记录
            
            return JsonResponse({'success': True, 'message': '课题删除成功', 'redirect_url': reverse('my_topics')})
        except TeacherUsers.DoesNotExist:
            return JsonResponse({'success': False, 'message': '教师信息不存在'}, status=404)
        except Tesk.DoesNotExist:
            return JsonResponse({'success': False, 'message': '课题不存在或无权限删除'}, status=404)





@method_decorator(login_required, name='dispatch')
class TeacherProfileNewView(View):
    """教师个人资料视图，支持静态展示和动态编辑切换"""
    
    def get(self, request):
        """处理GET请求，获取当前教师的详细资料"""
        # 验证用户是否为教师
        if not request.user.is_teacher:
            return HttpResponse("无权限访问该页面", status=403)
        
        try:
            # 获取当前教师的详细信息
            teacher_user = TeacherUsers.objects.get(user=request.user)
            
            # 渲染新的个人资料页面，传递教师数据
            return render(request, 'teacher/teacher_profile_new.html', {
                'teacher': teacher_user
            })
        except TeacherUsers.DoesNotExist:
            return HttpResponse("教师信息不存在", status=404)
        except Exception as e:
            return HttpResponse(f"获取个人资料失败：{str(e)}", status=500)
    
    def post(self, request):
        """处理POST请求，修改教师个人资料"""
        # 验证用户是否为教师
        if not request.user.is_teacher:
            return JsonResponse({'success': False, 'message': '无权限访问该功能'}, status=403)
        
        try:
            # 获取当前教师的详细信息
            teacher_user = TeacherUsers.objects.get(user=request.user)
            auth_user = request.user
            
            # 获取表单数据
            user_name = request.POST.get('user_name', '')
            email = request.POST.get('email', '')
            phone = request.POST.get('phone', '')
            major = request.POST.get('major', '')
            title = request.POST.get('title', '')
            
            # 表单验证
            if not user_name.strip():
                return JsonResponse({'success': False, 'message': '姓名不能为空'}, status=400)
            
            if email:
                try:
                    validate_email(email)
                except ValidationError:
                    return JsonResponse({'success': False, 'message': '邮箱格式无效'}, status=400)
            
            if phone:
                phone_regex = r'^1[3-9]\d{9}$'
                if not re.match(phone_regex, phone):
                    return JsonResponse({'success': False, 'message': '手机号格式无效'}, status=400)
            
            # 开启事务，更新教师信息
            with transaction.atomic():
                # 更新TeacherUsers表
                teacher_user.user_name = user_name
                teacher_user.email = email
                teacher_user.phone = phone
                teacher_user.major = major
                teacher_user.title = title
                teacher_user.save()
                
                # 更新关联的AuthUser表
                auth_user.save()
            
            # 准备返回的更新后数据
            updated_data = {
                'user_name': user_name,
                'major': major,
                'title': title
            }
            
            return JsonResponse({'success': True, 'message': '个人资料更新成功', 'updated_data': updated_data})
        except TeacherUsers.DoesNotExist:
            return JsonResponse({'success': False, 'message': '教师信息不存在'}, status=404)
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'修改个人资料失败：{str(e)}'}, status=500)


# @method_decorator(login_required, name='dispatch')
# class MyStudentsView(View):
#     """我的学生视图，用于查询教师所带领的学生信息"""
    
#     def get(self, request):
#         """返回我的学生页面"""
#         # 验证用户是否为教师
#         if not request.user.is_authenticated or not request.user.is_teacher:
#             return HttpResponse("无权限访问该页面", status=403)
        
#         try:
#             # 获取当前教师信息
#             teacher_user = TeacherUsers.objects.get(user=request.user)
            
#             # 查询当前教师所带领的学生，预加载student和tesk数据
#             students = TeskStu.objects.filter(teacher=teacher_user).select_related('student', 'tesk')
            
#             return render(request, 'teacher/my_students.html', {'students': students})
#         except TeacherUsers.DoesNotExist:
#             return HttpResponse("教师信息不存在", status=404)
#         except Exception as e:
#             # 打印完整的异常信息，方便调试
#             import traceback
#             traceback.print_exc()
#             return HttpResponse(f"获取学生列表失败：{str(e)}", status=500)


class AssignStudentView(View):
    """分配学生给课题视图"""
    
    def post(self, request):
        """处理学生分配请求"""
        # 打印所有请求数据，方便调试
        print(f"收到请求：方法={request.method}, 路径={request.path}, POST数据={request.POST}")
        
        # 验证用户是否已登录
        if not request.user.is_authenticated:
            print(f"用户未登录")
            return JsonResponse({'success': False, 'message': '用户未登录'}, status=401)
        
        # 验证用户是否为教师
        if not request.user.is_teacher:
            print(f"用户不是教师")
            return JsonResponse({'success': False, 'message': '无权限访问该功能'}, status=403)
        
        try:
            # 获取参数
            student_id = request.POST.get('student_id')
            topic_id = request.POST.get('topic_id')
            action = request.POST.get('action', 'agree')
            
            print(f"获取到参数：student_id={student_id}, topic_id={topic_id}, action={action}")
            
            # 参数验证
            if not student_id or not topic_id:
                print(f"学生ID或课题ID为空")
                return JsonResponse({'success': False, 'message': '学生ID和课题ID不能为空'}, status=400)
            
            # 验证topic_id是否为有效整数
            try:
                topic_id = int(topic_id)
            except ValueError:
                print(f"课题ID无效：{topic_id}")
                return JsonResponse({'success': False, 'message': '课题ID无效'}, status=400)
            
            # 获取当前教师信息
            teacher_user = TeacherUsers.objects.get(user=request.user)
            print(f"当前教师：{teacher_user.teach_id} - {teacher_user.user_name}")
            
            # 获取学生和课题
            try:
                student = StudentUsers.objects.get(stud_id=student_id)
                print(f"找到学生：{student.stud_id} - {student.user_name}")
                topic = Tesk.objects.get(tesk_id=topic_id, teacher=teacher_user)
                print(f"找到课题：{topic.tesk_id} - {topic.tesk_name}")
            except (StudentUsers.DoesNotExist, Tesk.DoesNotExist) as e:
                print(f"学生或课题不存在：{e}")
                return JsonResponse({'success': False, 'message': '学生或课题不存在'}, status=404)
            
            if action == 'agree':
                # 同意请求的逻辑
                with transaction.atomic():
                    try:
                        # 尝试获取现有记录，使用主键值查询
                        tesk_stu_record = TeskStu.objects.get(
                            teacher__teach_id=teacher_user.teach_id, 
                            student__stud_id=student.stud_id, 
                            tesk__tesk_id=topic.tesk_id
                        )
                        # 如果记录存在，将is_approved设为True
                        tesk_stu_record.is_approved = True
                        tesk_stu_record.save()
                    except TeskStu.DoesNotExist:
                        # 如果记录不存在，创建新记录
                        # 检查课题是否已满
                        if topic.current_students >= topic.max_students:
                            return JsonResponse({'success': False, 'message': '该课题已达到最大带课人数'}, status=400)
                        
                        # 创建学生课题关联，使用主键值而非模型实例
                        TeskStu.objects.create(
                            tesk_id=topic.tesk_id,
                            teach_id=teacher_user.teach_id,
                            stud_id=student.stud_id,
                            tesk_name=topic.tesk_name,
                            is_completed=False,
                            is_approved=True
                        )
                        
                        # 更新课题当前学生数
                        topic.current_students += 1
                        topic.save()
                
                return JsonResponse({'success': True, 'message': '同意请求成功'})
            elif action == 'reject':
                # 拒绝请求的逻辑：删除学生课题关联记录
                # 使用事务删除记录并更新课题学生数
                with transaction.atomic():
                    # 先查询要删除的记录的主键值，避免直接处理模型实例
                    print(f"开始拒绝请求，查询条件：student__stud_id={student.stud_id}, tesk__tesk_id={topic.tesk_id}, teacher__teach_id={teacher_user.teach_id}")
                    
                    # 先查看所有相关记录，用于调试
                    all_tesk_stu = TeskStu.objects.all()
                    print(f"所有TeskStu记录数量: {all_tesk_stu.count()}")
                    print(f"所有TeskStu记录: {list(all_tesk_stu.values())}")
                    
                    # 先获取要删除的记录的主键值列表
                    tesk_stu_ids = TeskStu.objects.filter(
                        student__stud_id=student.stud_id, 
                        tesk__tesk_id=topic.tesk_id,
                        teacher__teach_id=teacher_user.teach_id
                    ).values_list('tesk_stu_id', flat=True)
                    
                    print(f"查询到的tesk_stu_ids: {list(tesk_stu_ids)}")
                    
                    deleted_count = 0
                    if tesk_stu_ids:
                        # 使用主键值列表进行删除，避免模型实例哈希问题
                        deleted_count = TeskStu.objects.filter(tesk_stu_id__in=list(tesk_stu_ids)).delete()[0]
                    
                    print(f"实际删除的记录数量: {deleted_count}")
                    
                    # 只有当实际删除了记录时，才更新课题当前学生数
                    if deleted_count > 0 and topic.current_students > 0:
                        topic.current_students -= 1
                        topic.save()
                        print(f"更新后课题当前学生数: {topic.current_students}")
                    else:
                        print(f"未更新课题学生数，原因：删除记录数={deleted_count}, 当前学生数={topic.current_students}")
                
                return JsonResponse({'success': True, 'message': f'拒绝请求成功，删除了{deleted_count}条记录'})
            else:
                return JsonResponse({'success': False, 'message': '无效的操作类型'}, status=400)
        except TeacherUsers.DoesNotExist:
            return JsonResponse({'success': False, 'message': '教师信息不存在'}, status=404)
        except Exception as e:
            # 打印完整的异常信息，方便调试
            import traceback
            traceback.print_exc()
            return JsonResponse({'success': False, 'message': f'操作失败：{str(e)}'}, status=500)


@method_decorator(login_required, name='dispatch')
class UpdateStudentTopicView(View):
    """更新学生课题信息视图"""
    
    def post(self, request):
        """处理课题信息更新请求"""
        # 验证用户是否为教师
        if not request.user.is_teacher:
            return JsonResponse({'success': False, 'message': '无权限访问该功能'}, status=403)
        
        try:
            # 获取参数
            tesk_stu_id = request.POST.get('tesk_stu_id')
            is_completed = request.POST.get('is_completed')
            
            # 参数验证
            if not tesk_stu_id:
                return JsonResponse({'success': False, 'message': '学生课题关联ID不能为空'}, status=400)
            
            # 获取当前教师信息
            teacher_user = TeacherUsers.objects.get(user=request.user)
            
            # 查询学生课题关联记录
            try:
                tesk_stu = TeskStu.objects.get(tesk_stu_id=tesk_stu_id, teacher=teacher_user)
            except TeskStu.DoesNotExist:
                return JsonResponse({'success': False, 'message': '学生课题关联记录不存在'}, status=404)
            
            # 使用事务更新记录
            with transaction.atomic():
                # 更新课题完成状态
                if is_completed is not None:
                    tesk_stu.is_completed = is_completed.lower() == 'true'
                    tesk_stu.save()
                    
                    # 更新课题的完成状态
                    # 检查该课题下所有学生是否都已完成
                    all_completed = all(ts.is_completed for ts in TeskStu.objects.filter(tesk=tesk_stu.tesk))
                    tesk_stu.tesk.is_finished = all_completed
                    tesk_stu.tesk.save()
            
            return JsonResponse({'success': True, 'message': '课题信息更新成功'})
        except TeacherUsers.DoesNotExist:
            return JsonResponse({'success': False, 'message': '教师信息不存在'}, status=404)
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'更新失败：{str(e)}'}, status=500)


@method_decorator(login_required, name='dispatch')
class RemoveStudentView(View):
    """解除学生与课题关联视图"""
    
    def post(self, request):
        """处理解除关联请求"""
        # 验证用户是否为教师
        if not request.user.is_teacher:
            return JsonResponse({'success': False, 'message': '无权限访问该功能'}, status=403)
        
        try:
            # 获取参数
            tesk_stu_id = request.POST.get('tesk_stu_id')
            
            # 参数验证
            if not tesk_stu_id:
                return JsonResponse({'success': False, 'message': '学生课题关联ID不能为空'}, status=400)
            
            # 获取当前教师信息
            teacher_user = TeacherUsers.objects.get(user=request.user)
            
            # 查询学生课题关联记录
            try:
                tesk_stu = TeskStu.objects.get(tesk_stu_id=tesk_stu_id, teacher=teacher_user)
            except TeskStu.DoesNotExist:
                return JsonResponse({'success': False, 'message': '学生课题关联记录不存在'}, status=404)
            
            # 使用事务删除记录并更新课题学生数
            with transaction.atomic():
                # 保存课题引用，以便后续更新学生数
                topic = tesk_stu.tesk
                
                # 删除学生课题关联
                tesk_stu.delete()
                
                # 更新课题当前学生数（确保不小于0）
                topic.current_students = max(0, topic.current_students - 1)
                topic.save()
            
            return JsonResponse({'success': True, 'message': '已成功解除学生与课题的关联'})
        except TeacherUsers.DoesNotExist:
            return JsonResponse({'success': False, 'message': '教师信息不存在'}, status=404)


@method_decorator(login_required, name='dispatch')
class UploadThesisView(View):
    """毕设提交视图，用于学生提交毕设作品和论文"""
    
    def get(self, request):
        """处理GET请求，返回上传页面"""
        if not request.user.is_student:
            return HttpResponse("无权限访问该页面", status=403)
        
        try:
            # 获取当前学生的课题关联
            student = StudentUsers.objects.get(user=request.user)
            tesk_stu = TeskStu.objects.filter(student=student).first()
            
            # 获取已上传的论文信息
            thesis = Thesis.objects.filter(tesk_stu=tesk_stu).first() if tesk_stu else None
            
            return render(request, 'student/upload_thesis.html', {
                'student': student,
                'tesk_stu': tesk_stu,
                'thesis': thesis
            })
        except StudentUsers.DoesNotExist:
            return HttpResponse("学生信息不存在", status=404)
        except Exception as e:
            return HttpResponse(f"获取课题信息失败：{str(e)}", status=500)
    
    def post(self, request):
        """处理POST请求，实现毕设作品和论文上传功能"""
        # 验证用户是否为学生
        if not request.user.is_student:
            return JsonResponse({'success': False, 'message': '无权限访问该功能'}, status=403)
        
        try:
            # 获取表单数据
            tesk_stu_id = request.POST.get('tesk_stu_id')
            title = request.POST.get('title')
            thesis_file = request.FILES.get('thesis_file')
            grad_design_file = request.FILES.get('grad_design_file')
            
            # 参数验证
            if not tesk_stu_id or not title:
                return JsonResponse({'success': False, 'message': '课题ID和标题不能为空'}, status=400)
            
            # 验证课题关联是否存在且属于当前学生
            try:
                student = StudentUsers.objects.get(user=request.user)
                tesk_stu = TeskStu.objects.get(tesk_stu_id=tesk_stu_id, student=student)
            except (StudentUsers.DoesNotExist, TeskStu.DoesNotExist):
                return JsonResponse({'success': False, 'message': '课题关联不存在或不属于当前学生'}, status=404)
            
            # 保存或更新论文记录
            thesis, created = Thesis.objects.get_or_create(
                tesk_stu=tesk_stu,
                defaults={
                    'title': title,
                    'status': 'submitted'
                }
            )
            
            # 如果是更新，更新标题和状态
            if not created:
                thesis.title = title
                thesis.status = 'submitted'
            
            # 构建相对文件存储路径
            from django.conf import settings
            import os
            import datetime
            
            # 相对路径基础目录（相对于项目根目录）
            relative_base = 'title'
            # 论文专属文件夹（使用tesk_stu_id字段）
            thesis_folder = os.path.join(relative_base, str(tesk_stu.tesk_stu_id))
            
            # 完整基础路径（用于创建文件夹）
            # 基于项目根目录（上一级目录）构建路径，而不是Django项目目录
            project_root = os.path.dirname(settings.BASE_DIR)
            full_base = os.path.join(project_root, thesis_folder)
            # 确保文件夹存在
            if not os.path.exists(full_base):
                os.makedirs(full_base)
            
            # 生成时间戳
            timestamp = datetime.datetime.now().strftime('%Y%m%d%H%M%S')
            
            # 处理论文文件（如果提供）
            if thesis_file:
                # 生成统一命名的文件名
                original_ext = thesis_file.name.split('.')[-1].lower() if '.' in thesis_file.name else ''
                new_filename = f"{student.stud_id}_{timestamp}_thesis.{original_ext}"
                
                # 构建完整文件路径（用于保存文件）
                full_path = os.path.join(full_base, new_filename)
                
                # 构建相对文件路径（用于存储到数据库）
                relative_path = os.path.join(thesis_folder, new_filename).replace('\\', '/')
                
                # 保存论文文件到指定路径
                with open(full_path, 'wb+') as destination:
                    for chunk in thesis_file.chunks():
                        destination.write(chunk)
                
                # 更新论文记录的论文文件信息
                thesis.file_path = relative_path
                thesis.file_format = original_ext
                thesis.file_size = thesis_file.size
            
            # 处理毕设作品文件（如果提供）
            if grad_design_file:
                # 生成统一命名的文件名
                original_ext = grad_design_file.name.split('.')[-1].lower() if '.' in grad_design_file.name else ''
                new_filename = f"{student.stud_id}_{timestamp}_grad_design.{original_ext}"
                
                # 构建毕业设计文件的完整路径和相对路径
                grad_design_full_path = os.path.join(full_base, new_filename)
                grad_design_relative_path = os.path.join(thesis_folder, new_filename).replace('\\', '/')
                
                # 保存毕业设计文件
                with open(grad_design_full_path, 'wb+') as destination:
                    for chunk in grad_design_file.chunks():
                        destination.write(chunk)
                
                # 更新论文记录的毕业设计文件路径
                thesis.grad_design_path = grad_design_relative_path
            
            # 保存论文记录
            thesis.save()
            
            return JsonResponse({'success': True, 'message': '提交成功', 'thesis_id': thesis.thesis_id})
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'提交失败：{str(e)}'}, status=500)


@method_decorator(login_required, name='dispatch')
class TopicSubmissionView(View):
    """学生论文标题提交视图"""
    
    def get(self, request):
        """处理GET请求，返回论文标题提交页面"""
        return render(request, 'student/topic_submission.html', {'student': request.user})
    
    def post(self, request):
        """处理POST请求，提交论文标题"""
        try:
            # 获取当前学生
            student = StudentUsers.objects.get(user=request.user)
            
            # 获取论文标题
            thesis_title = request.POST.get('thesis_title', '').strip()
            
            # 验证论文标题
            if not thesis_title:
                return JsonResponse({'success': False, 'message': '论文标题不能为空'}, status=400)
            
            # 获取学生的课题关联
            tesk_stu = TeskStu.objects.filter(student=student).first()
            if not tesk_stu:
                return JsonResponse({'success': False, 'message': '您尚未选择课题，请先选择课题'}, status=400)
            
            # 保存论文标题到thesis表
            # 注意：这里简化处理，仅保存标题，其他字段使用默认值或空值
            thesis = Thesis(
                tesk_stu=tesk_stu,
                title=thesis_title,
                file_path='',
                file_format='',
                file_size=0,
                grad_design_path='',
                status='submitted'  # 默认为已提交状态
            )
            thesis.save()
            
            return JsonResponse({'success': True, 'message': '论文标题提交成功'})
        except StudentUsers.DoesNotExist:
            return JsonResponse({'success': False, 'message': '学生信息不存在'}, status=404)
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'论文标题提交失败：{str(e)}'}, status=500)


@method_decorator(login_required, name='dispatch')
class MyTopicView(View):
    """学生我的课题视图"""
    
    def get(self, request):
        """处理GET请求，返回我的课题页面"""
        try:
            # 获取当前学生的User对象对应的StudentUsers对象
            student = StudentUsers.objects.get(user=request.user)
            
            # 获取学生的课题关联
            tesk_stu = TeskStu.objects.filter(student=student).first()
            
            # 检查是否有关联的论文
            thesis = Thesis.objects.filter(tesk_stu=tesk_stu).first() if tesk_stu else None
            
            return render(request, 'student/my_topic.html', {
                'student': student,
                'has_topic': tesk_stu is not None,
                'tesk_stu': tesk_stu,
                'thesis': thesis
            })
        except StudentUsers.DoesNotExist:
            return HttpResponse("学生信息不存在", status=404)
        except Exception as e:
            return HttpResponse(f"获取课题信息失败：{str(e)}", status=500)


@method_decorator(login_required, name='dispatch')
class CancelTopicView(View):
    """学生取消课题视图"""
    
    def post(self, request):
        """处理POST请求，取消课题"""
        try:
            # 这里应该实现取消课题的逻辑
            # 暂时返回成功响应
            return JsonResponse({'success': True, 'message': '课题取消成功'})
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'课题取消失败：{str(e)}'}, status=500)


@method_decorator(login_required, name='dispatch')
class ThesisListView(View):
    """论文列表视图，用于教师查看论文列表"""
    
    def get(self, request):
        """处理GET请求，返回论文列表页面"""
        if not request.user.is_teacher:
            return HttpResponse("无权限访问该页面", status=403)
        
        try:
            # 获取当前教师的信息
            teacher = TeacherUsers.objects.get(user=request.user)
            
            # 获取教师的所有论文信息
            # 通过tesk_stu关联获取教师的所有论文
            theses = Thesis.objects.filter(tesk_stu__teacher=teacher).select_related('tesk_stu', 'tesk_stu__student', 'tesk_stu__tesk')
            
            # 渲染论文列表页面，传递论文数据和空的筛选条件
            return render(request, 'teacher/thesis_list.html', {
                'theses': theses,
                'teacher': teacher,
                'status': '',
                'student_name': ''
            })
        except TeacherUsers.DoesNotExist:
            return HttpResponse("教师信息不存在", status=404)
        except Exception as e:
            return HttpResponse(f"获取论文列表失败：{str(e)}", status=500)
    
    def post(self, request):
        """处理POST请求，实现论文列表的筛选功能"""
        if not request.user.is_teacher:
            return JsonResponse({'success': False, 'message': '无权限访问该功能'}, status=403)
        
        try:
            # 获取当前教师的信息
            teacher = TeacherUsers.objects.get(user=request.user)
            
            # 获取筛选条件
            status = request.POST.get('status', '')
            student_name = request.POST.get('student_name', '')
            
            # 构建查询
            query = Thesis.objects.filter(tesk_stu__teacher=teacher)
            
            # 应用筛选条件
            if status:
                query = query.filter(status=status)
            if student_name:
                query = query.filter(tesk_stu__student__user_name__icontains=student_name)
            
            # 执行查询并渲染结果
            theses = query.select_related('tesk_stu', 'tesk_stu__student', 'tesk_stu__tesk')
            
            # 返回JSON响应，包含筛选后的论文列表
            return render(request, 'teacher/thesis_list.html', {
                'theses': theses,
                'teacher': teacher,
                'status': status,
                'student_name': student_name
            })
        except TeacherUsers.DoesNotExist:
            return JsonResponse({'success': False, 'message': '教师信息不存在'}, status=404)
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'筛选论文列表失败：{str(e)}'}, status=500)


@method_decorator(login_required, name='dispatch')
class ThesisDetailView(View):
    """论文详情视图，用于教师查看论文详情和更新论文状态"""
    
    def get(self, request, thesis_id):
        """处理GET请求，返回论文详情页面"""
        if not request.user.is_teacher:
            return HttpResponse("无权限访问该页面", status=403)
        
        try:
            # 获取当前教师的信息
            teacher = TeacherUsers.objects.get(user=request.user)
            
            # 获取论文详情
            thesis = Thesis.objects.get(thesis_id=thesis_id, tesk_stu__teacher=teacher)
            
            # 渲染论文详情页面，传递论文数据
            return render(request, 'teacher/thesis_detail.html', {
                'thesis': thesis,
                'teacher': teacher
            })
        except TeacherUsers.DoesNotExist:
            return HttpResponse("教师信息不存在", status=404)
        except Thesis.DoesNotExist:
            return HttpResponse("论文信息不存在或无权限访问", status=404)
        except Exception as e:
            return HttpResponse(f"获取论文详情失败：{str(e)}", status=500)
    
    def post(self, request, thesis_id):
        """处理POST请求，更新论文状态"""
        if not request.user.is_teacher:
            return JsonResponse({'success': False, 'message': '无权限访问该功能'}, status=403)
        
        try:
            # 获取当前教师的信息
            teacher = TeacherUsers.objects.get(user=request.user)
            
            # 获取论文详情
            thesis = Thesis.objects.get(thesis_id=thesis_id, tesk_stu__teacher=teacher)
            
            # 获取新的状态
            new_status = request.POST.get('status')
            
            # 验证状态值是否有效
            valid_statuses = ['draft', 'submitted', 'reviewed', 'rejected', 'approved']
            if new_status not in valid_statuses:
                return JsonResponse({'success': False, 'message': '无效的状态值'}, status=400)
            
            # 更新论文状态
            thesis.status = new_status
            thesis.save()
            
            # 返回成功响应
            return JsonResponse({'success': True, 'message': '状态更新成功', 'new_status': new_status})
        except TeacherUsers.DoesNotExist:
            return JsonResponse({'success': False, 'message': '教师信息不存在'}, status=404)
        except Thesis.DoesNotExist:
            return JsonResponse({'success': False, 'message': '论文信息不存在或无权限访问'}, status=404)
        except Exception as e:
            return JsonResponse({'success': False, 'message': f'更新状态失败：{str(e)}'}, status=500)


