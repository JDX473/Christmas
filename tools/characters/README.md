# 归途 · 角色制作

游戏直接读取已打包的 `encounter/models` 目录。服务器只需提供静态文件。Blender、Python 和 Node 仅用于重新制作模型。

## 编辑

`Encounter.blend` 的 Husky 和 Butterfly 分别有 24 根和 16 根骨骼。蝴蝶的头部、触角、足部、前后翅、翅尖和水滴分别绑定骨骼。时间轴第 1 到 49 帧是循环动作预览，围巾图案已嵌入。游戏根据行走距离、台阶高度和相遇动画的时间驱动骨骼，控制代码在 `encounter/actors.js`。水晶翼的透明度、切面高光和星光触角的光晕由游戏实时渲染，编辑时请保留 Silk 的 UV 坐标。

`build.py` 创建两档模型、未压缩的 GLB 和可编辑的特写版 Blender 文件。运行时请选择新的输出目录，以免覆盖手动调整过的模型。美术编辑后可从 Blender 的静止姿态导出两档 GLB 并单独运行打包命令。导出时将两套骨架物体的位置归零，保留骨骼名称、蒙皮、节点名称及活动顶点色，启用 Y 向上，关闭动画导出。

## 重建

以下 PowerShell 命令在项目根目录执行，使用 Python 3.13 和 Node 22。工具和未压缩模型存放在站点目录外。

```powershell
$work = Join-Path (Split-Path $PWD -Parent) 'character-build'
New-Item -ItemType Directory -Path $work -Force
python.exe -m venv "$work/venv"
& "$work/venv/Scripts/python.exe" -m pip install bpy==5.2.6 numpy==2.2.3 Pillow
Copy-Item tools/characters/package.json $work
npm.cmd install --prefix $work --no-audit --no-fund
& "$work/venv/Scripts/python.exe" tools/characters/build.py "$work/assets"
node.exe tools/characters/pack.mjs "$work/node_modules" "$work/assets"
node.exe --test tests/characters.test.mjs tests/encounter.test.mjs
```

打包脚本复用项目的 Three.js r160，内置 Meshopt 解码器。每个 GLB 在压缩后解码回读并进行 glTF 校验。围巾是唯一的位图，采用内嵌 PNG，其他色彩使用顶点色和材质。首次进入只读取 stage.glb，踩下爪印后后台读取 portrait.glb。特写加载失败时继续用远景版，远景加载失败则使用内置角色。
