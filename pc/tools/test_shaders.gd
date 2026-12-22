extends SceneTree
# Все ли шейдеры предметов собираются
func _init() -> void:
	for id: String in Core.ids: Core.material(id); await process_frame
	print("шейдеров: ", Core.ids.size()); quit()
