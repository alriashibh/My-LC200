package local.landcruiser.automotive

import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

/** Normal application only. HOME registration remains gated on preservation tests. */
class MainActivity : ComponentActivity() {
 override fun onCreate(savedInstanceState: Bundle?) {
  super.onCreate(savedInstanceState)
  setContent {
   var arabic by remember { mutableStateOf(false) }
   var probe by remember { mutableStateOf(false) }
   MaterialTheme {
    Surface(Modifier.fillMaxSize()) {
     Column(Modifier.padding(32.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
      Text("LandCruiser Automotive OS", style = MaterialTheme.typography.headlineMedium)
      Text(if (arabic) "لا يوجد اتصال موثّق ببيانات المركبة" else "No verified vehicle data connection")
      Button(onClick = { arabic = !arabic }) { Text(if (arabic) "English" else "العربية") }
      Button(onClick = { probe = !probe }) { Text(if (arabic) "معلومات Android المحلية" else "Local Android information") }
      if (probe) {
       Text("API ${Build.VERSION.SDK_INT} / Android ${Build.VERSION.RELEASE}")
       Text("Board: ${Build.BOARD} / ABI: ${Build.SUPPORTED_ABIS.joinToString()}")
       Text("Display: ${resources.displayMetrics.widthPixels} × ${resources.displayMetrics.heightPixels}")
      }
      Text(if (arabic) "أساس تطوير غير مختبر على الشاشة. لا تحكم بالمركبة." else "Development foundation; not head-unit validated. No vehicle controls.")
     }
    }
   }
  }
 }
}
