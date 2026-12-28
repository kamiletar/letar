package com.letar.animatrona.player

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.provider.DocumentsContract

/** Временные права системного диалога живут только до завершения этого экрана. */
class FolderPickerActivity : Activity() {
    companion object {
        const val TREE = "tree"
        const val NEW_GRANT = "newGrant"
        const val DENIED = RESULT_FIRST_USER
        private const val PICK = 1
        private const val READ = Intent.FLAG_GRANT_READ_URI_PERMISSION
        private const val REQUIRED = READ or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
    }

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        if (state != null) return
        try {
            startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(REQUIRED), PICK)
        } catch (_: Exception) {
            setResult(DENIED)
            finish()
        }
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != PICK) return
        if (resultCode == RESULT_OK) {
            try {
                val tree = requireNotNull(requireNotNull(data).data)
                require(tree.scheme == "content" && DocumentsContract.isTreeUri(tree))
                require((data.flags and REQUIRED) == REQUIRED)
                val existing = contentResolver.persistedUriPermissions.any { it.uri == tree && it.isReadPermission }
                contentResolver.takePersistableUriPermission(tree, READ)
                // Не передаём Intent провайдера с временной записью в основное окно.
                setResult(RESULT_OK, Intent().putExtra(TREE, tree.toString()).putExtra(NEW_GRANT, !existing))
            } catch (_: Exception) {
                setResult(DENIED)
            }
        }
        finish()
    }
}
