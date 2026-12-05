# -*- coding: utf-8 -*-
"""
PythonAnywhere WSGI 入口。

用法：把本文件内容复制到 PythonAnywhere「Web」页显示的 WSGI 配置文件
（/var/www/<用户名>_pythonanywhere_com_wsgi.py），并把 PROJECT_HOME
改成你上传代码的目录，例如 /home/wangziheng/teacher-workbench-admin。
"""

import os
import sys

PROJECT_HOME = os.path.dirname(os.path.abspath(__file__))
if not os.path.exists(os.path.join(PROJECT_HOME, "server.py")):
    # 如果本文件被复制到 /var/www，需要手动指定项目目录
    PROJECT_HOME = "/home/你的用户名/teacher-workbench-admin"

if PROJECT_HOME not in sys.path:
    sys.path.insert(0, PROJECT_HOME)

from server import app as application  # noqa: E402
