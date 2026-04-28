from django.db import models
from django.contrib.auth.models import User

# Create your models here.
class VocabularySection(models.Model):
    """
    Model to store vocabulary sections for organizing words.
    """
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True, null=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)
    is_default = models.BooleanField(default=False)  # For "All Words" section
    is_daily = models.BooleanField(default=False)  # For "Daily Words" section
    
    class Meta:
        unique_together = ('name', 'user')
    
    def __str__(self):
        return f'{self.name} - {self.user.username}'

class Vocabulary(models.Model):
    """
    Model to store a user's vocabulary words.
    """
    word = models.CharField(max_length=100)
    translation = models.CharField(max_length=255, blank=True, null=True)
    meaning = models.TextField()
    example = models.TextField(blank=True, null=True)
    when_to_use = models.TextField(blank=True, null=True)  # New field
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    section = models.ForeignKey(VocabularySection, on_delete=models.CASCADE, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ('word', 'user', 'section')

    def __str__(self):
        return f'{self.word} - {self.user.username} - {self.section.name if self.section else "No Section"}'

class QuizResult(models.Model):
    """
    Model to store quiz results for tracking user progress.
    """
    QUIZ_TYPES = [
        ('translation-to-word', 'Translation to Word'),
        ('word-to-translation', 'Word to Translation'),
    ]
    
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    section = models.ForeignKey(VocabularySection, on_delete=models.CASCADE)
    quiz_type = models.CharField(max_length=50, choices=QUIZ_TYPES)
    total_questions = models.IntegerField()
    correct_answers = models.IntegerField()
    percentage = models.IntegerField()
    answers = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f'{self.user.username} - {self.section.name} - {self.percentage}%'

class Profile(models.Model):
    """
    Model to store user profile information including profile picture.
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    picture = models.ImageField(upload_to='profile_pics/', default='default.png', blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f'{self.user.username} Profile'

class FriendRequest(models.Model):
    """
    Model to store friend requests between users.
    """
    from_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='friend_requests_sent')
    to_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='friend_requests_received')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ('from_user', 'to_user')
    
    def __str__(self):
        return f'{self.from_user.username} -> {self.to_user.username}'

class Friendship(models.Model):
    """
    Model to store accepted friendships between users.
    """
    user1 = models.ForeignKey(User, on_delete=models.CASCADE, related_name='friendships1')
    user2 = models.ForeignKey(User, on_delete=models.CASCADE, related_name='friendships2')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ('user1', 'user2')
    
    def __str__(self):
        return f'{self.user1.username} & {self.user2.username}'
    
    def get_friend(self, user):
        if self.user1 == user:
            return self.user2
        return self.user1

class SharedSection(models.Model):
    """
    Model to store shared sections between users.
    """
    section = models.ForeignKey(VocabularySection, on_delete=models.CASCADE, related_name='shared_sections')
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sections_shared')
    shared_with = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sections_received')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ('section', 'shared_with')
        verbose_name_plural = 'Shared Sections'
    
    def __str__(self):
        return f'{self.owner.username} shared "{self.section.name}" with {self.shared_with.username}'
    
