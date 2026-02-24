from django.db import models
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin, BaseUserManager
from django.utils import timezone
from django.dispatch import receiver
from django.db.models.signals import post_save, post_delete


class AuthUserManager(BaseUserManager):
    def create_user(self, user_name, user_id=None, password=None, is_teacher=False, is_student=False, **extra_fields):
        """创建并保存一个普通用户"""
        if not user_name:
            raise ValueError('必须提供用户名')
        
        # 验证角色选择：不能同时是老师和学生
        if is_teacher and is_student:
            raise ValueError('用户不能同时是老师和学生')
        
        # 设置角色到extra_fields中
        extra_fields.setdefault('is_teacher', is_teacher)
        extra_fields.setdefault('is_student', is_student)
        
        # 验证必须选择一种角色
        if not (is_teacher or is_student or extra_fields.get('is_superuser')):
            raise ValueError('必须选择一种角色：教师、学生或管理员')
        
        # 自动生成user_id逻辑
        if user_id is None:
            # 确定前缀（应用优先级：教师 > 管理员 > 学生）
            if is_teacher:
                prefix = "teacher"
            elif extra_fields.get('is_superuser') or extra_fields.get('is_staff'):
                prefix = "admin"
            elif is_student:
                prefix = "student"
            
            # 生成唯一序号
            count = self.model.objects.filter(user_id__startswith=prefix).count() + 1
            user_id = f"{prefix}{count}"
        
        user = self.model(
            user_id=user_id,
            user_name=user_name,
            **extra_fields
        )
        user.set_password(password)
        user.save(using=self._db)
        return user
    
    def create_superuser(self, user_name, user_id=None, password=None, is_teacher=False, is_student=False, **extra_fields):
        """创建并保存一个超级用户"""
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        
        if extra_fields.get('is_staff') is not True:
            raise ValueError('超级用户必须设置is_staff=True')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('超级用户必须设置is_superuser=True')
        
        # 超级用户可以同时设置角色，但我们仍然验证基本逻辑
        if is_teacher and is_student:
            raise ValueError('用户不能同时是老师和学生')
        
        extra_fields.setdefault('is_teacher', is_teacher)
        extra_fields.setdefault('is_student', is_student)
        
        return self.create_user(
            user_name,
            user_id,
            password,
            **extra_fields
        )


class AuthUser(AbstractBaseUser, PermissionsMixin):
    """自定义用户模型"""
    id = models.BigAutoField(primary_key=True)
    user_id = models.CharField(max_length=50, unique=True, verbose_name='用户唯一标识')
    user_name = models.CharField(max_length=100, unique=True, verbose_name='用户名')
    password = models.CharField(max_length=128, verbose_name='密码')
    is_teacher = models.BooleanField(default=False, verbose_name='是否为老师')
    is_student = models.BooleanField(default=False, verbose_name='是否为学生')
    is_staff = models.BooleanField(default=False, verbose_name='是否为管理员')
    is_active = models.BooleanField(default=True, verbose_name='是否激活')
    date_joined = models.DateTimeField(default=timezone.now, verbose_name='加入时间')
    
    objects = AuthUserManager()
    
    USERNAME_FIELD = 'user_name'
    REQUIRED_FIELDS = ['user_id']
    
    class Meta:
        db_table = 'auth_user'
        verbose_name = '用户'
        verbose_name_plural = '用户'
    
    def clean(self):
        """验证模型数据"""
        super().clean()
        # 验证角色选择：不能同时是老师和学生
        if self.is_teacher and self.is_student:
            raise ValueError('用户不能同时是老师和学生')
    
    def __str__(self):
        """返回用户的字符串表示"""
        return self.user_name


class TeacherUsers(models.Model):
    """老师用户模型"""
    user = models.ForeignKey(
        AuthUser,
        to_field='user_id',
        on_delete=models.CASCADE,
        db_column='user_id',
        verbose_name='关联用户'
    )
    teach_id = models.CharField(max_length=50, unique=True, verbose_name='教师表的主键id')
    user_name = models.CharField(max_length=100, null=True, blank=True, verbose_name='用户名')
    password = models.CharField(max_length=128, verbose_name='密码')
    email = models.EmailField(max_length=255, null=True, blank=True, verbose_name='电子邮箱')
    phone = models.CharField(max_length=11, null=True, blank=True, verbose_name='手机号码')
    major = models.CharField(max_length=255, null=True, blank=True, verbose_name='专业信息')
    title = models.CharField(max_length=50, null=True, blank=True, verbose_name='职称')
    
    class Meta:
        db_table = 'teacher_users'
        verbose_name = '老师用户'
        verbose_name_plural = '老师用户'
    
    def __str__(self):
        """返回老师用户的字符串表示"""
        return self.user_name


class StudentUsers(models.Model):
    """学生用户模型"""
    user = models.ForeignKey(
        AuthUser,
        to_field='user_id',
        on_delete=models.CASCADE,
        db_column='user_id',
        verbose_name='关联用户'
    )
    stud_id = models.CharField(max_length=50, unique=True, verbose_name='学生表的主键id')
    user_name = models.CharField(max_length=100, null=True, blank=True, verbose_name='用户名')
    password = models.CharField(max_length=128, verbose_name='密码')
    email = models.EmailField(max_length=255, null=True, blank=True, verbose_name='电子邮箱')
    phone = models.CharField(max_length=11, null=True, blank=True, verbose_name='手机号码')
    major = models.CharField(max_length=255, null=True, blank=True, verbose_name='专业信息')
    is_graduated = models.BooleanField(default=False, verbose_name='是否毕业')
    
    class Meta:
        db_table = 'student_users'
        verbose_name = '学生用户'
        verbose_name_plural = '学生用户'
    
    def __str__(self):
        """返回学生用户的字符串表示"""
        return self.user_name


class Tesk(models.Model):
    """教师课题信息模型"""
    tesk_id = models.BigAutoField(primary_key=True, verbose_name='课题ID')
    teacher = models.ForeignKey(
        TeacherUsers,
        to_field='teach_id',
        on_delete=models.CASCADE,
        db_column='teach_id',
        verbose_name='教师ID'
    )
    teacher_name = models.CharField(max_length=100, verbose_name='教师名称')
    tesk_name = models.CharField(max_length=255, verbose_name='课题名称')
    max_students = models.IntegerField(default=0, verbose_name='带课人数')
    current_students = models.IntegerField(default=0, verbose_name='已带人数')
    is_finished = models.BooleanField(default=False, verbose_name='是否结束')
    
    # 剩余人数作为计算字段，不存储在数据库中
    @property
    def remaining_students(self):
        return self.max_students - self.current_students
    
    class Meta:
        db_table = 'tesk'
        verbose_name = '课题信息'
        verbose_name_plural = '课题信息'
        # 添加索引
        indexes = [
            models.Index(fields=['teacher', 'tesk_name'], name='idx_tesk_teacher'),
            models.Index(fields=['tesk_name'], name='idx_tesk_name'),
        ]
    
    def __str__(self):
        return self.tesk_name


class TeskStu(models.Model):
    """学生选课情况模型"""
    tesk_stu_id = models.AutoField(primary_key=True, verbose_name='选课记录主键ID')
    tesk = models.ForeignKey(
        Tesk,
        on_delete=models.CASCADE,
        db_column='tesk_id',
        verbose_name='课题表的主键id'
    )
    teacher = models.ForeignKey(
        TeacherUsers,
        to_field='teach_id',
        on_delete=models.CASCADE,
        db_column='teach_id',
        verbose_name='教师ID'
    )
    student = models.ForeignKey(
        StudentUsers,
        to_field='stud_id',
        on_delete=models.CASCADE,
        db_column='stud_id',
        verbose_name='学生ID'
    )
    tesk_name = models.CharField(max_length=255, verbose_name='课题名称')
    is_completed = models.BooleanField(default=False, verbose_name='课题情况')
    is_approved = models.BooleanField(default=False, verbose_name='是否同意')
    
    class Meta:
        db_table = 'tesk_stu'
        verbose_name = '学生选课情况'
        verbose_name_plural = '学生选课情况'
        # 添加唯一约束，确保课题ID、教师ID和学生ID的组合唯一
        constraints = [
            models.UniqueConstraint(fields=['tesk', 'teacher', 'student'], name='unique_tesk_teacher_student'),
        ]
        # 添加索引
        indexes = [
            models.Index(fields=['teacher', 'tesk_name'], name='idx_teskstu_main'),
            models.Index(fields=['student'], name='idx_teskstu_student'),
            models.Index(fields=['teacher'], name='idx_teskstu_teacher'),
            models.Index(fields=['is_completed'], name='idx_teskstu_completed'),
        ]
    
    def __str__(self):
        """返回学生选课的字符串表示"""
        return f"{self.student.user_name} - {self.tesk_name}"


class Thesis(models.Model):
    """学生论文信息模型"""
    # 论文ID（主键，自动生成）
    thesis_id = models.BigAutoField(primary_key=True, verbose_name='论文ID')
    
    # 课题关联（外键，关联tesk_stu表的主键ID）
    tesk_stu = models.ForeignKey(
        TeskStu,
        on_delete=models.CASCADE,
        db_column='tesk_stu_id',
        verbose_name='课题关联ID'
    )
    
    # 论文标题
    title = models.CharField(max_length=255, verbose_name='论文标题')
    
    # 论文文件相对路径
    file_path = models.CharField(max_length=300, null=True, blank=True, verbose_name='论文文件路径')
    
    # 毕业设计文件相对路径
    grad_design_path = models.CharField(max_length=300, null=True, blank=True, verbose_name='毕业设计文件路径')
    
    # 提交时间
    submit_time = models.DateTimeField(auto_now_add=True, verbose_name='提交时间')
    
    # 文件格式
    file_format = models.CharField(max_length=10, null=True, blank=True, verbose_name='文件格式')
    
    # 文件大小（单位：字节）
    file_size = models.IntegerField(null=True, blank=True, verbose_name='文件大小')
    
    # 论文状态
    STATUS_CHOICES = (
        ('draft', '草稿'),
        ('submitted', '已提交'),
        ('reviewed', '已审核'),
        ('rejected', '已驳回'),
        ('approved', '已通过'),
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='draft',
        verbose_name='论文状态'
    )
    
    class Meta:
        db_table = 'thesis'
        verbose_name = '论文信息'
        verbose_name_plural = '论文信息'
        indexes = [
            models.Index(fields=['tesk_stu'], name='idx_thesis_tesk_stu'),
            models.Index(fields=['status'], name='idx_thesis_status'),
            models.Index(fields=['submit_time'], name='idx_thesis_submit_time'),
        ]
    
    def __str__(self):
        return f"{self.tesk_stu.student.user_name} - {self.title}"
    
    @property
    def full_file_path(self):
        """获取完整文件路径"""
        import os
        from django.conf import settings
        return os.path.join(settings.BASE_DIR, self.file_path)
    
    @property
    def file_name(self):
        """获取论文文件名"""
        import os
        return os.path.basename(self.file_path) if self.file_path else ''
    
    @property
    def grad_design_file_name(self):
        """获取毕设作品文件名"""
        import os
        return os.path.basename(self.grad_design_path) if self.grad_design_path else ''


# 以类的形式编写信号处理
class TeskStatusHandler:
    """课题状态处理器，用于更新课题的完成状态"""
    
    @staticmethod
    @receiver(post_save, sender=TeskStu)
    def on_tesk_stu_save(sender, instance, **kwargs):
        """当TeskStu记录保存时，更新对应的Tesk的is_finished状态"""
        TeskStatusHandler.update_tesk_status(instance.tesk_id)
    
    @staticmethod
    @receiver(post_delete, sender=TeskStu)
    def on_tesk_stu_delete(sender, instance, **kwargs):
        """当TeskStu记录删除时，更新对应的Tesk的is_finished状态"""
        TeskStatusHandler.update_tesk_status(instance.tesk_id)
    
    @staticmethod
    def update_tesk_status(tesk_id):
        """更新Tesk的is_finished状态"""
        # 获取该课题下的所有TeskStu记录
        tesk_stus = TeskStu.objects.filter(tesk_id=tesk_id)
        
        # 获取该课题记录
        try:
            tesk = Tesk.objects.get(tesk_id=tesk_id)
        except Tesk.DoesNotExist:
            return
        
        # 如果该课题下没有学生记录，不更新状态
        if tesk_stus.count() == 0:
            return
        
        # 检查所有学生记录是否都已完成
        all_completed = all(ts.is_completed for ts in tesk_stus)
        
        # 更新Tesk的is_finished状态
        if tesk.is_finished != all_completed:
            tesk.is_finished = all_completed
            tesk.save()
