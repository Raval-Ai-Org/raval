package ai.mellox.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class LinksTest {

    @Test
    public void onlyMelloxStaysInTheApp() {
        assertEquals(Links.Place.APP, Links.placeOf("https", "mellox.ai"));
        assertEquals(Links.Place.BROWSER, Links.placeOf("http", "mellox.ai"));
        assertEquals(Links.Place.BROWSER, Links.placeOf("https", "mellox.ai.evil.com"));
        assertEquals(Links.Place.BROWSER, Links.placeOf("https", "accounts.google.com"));
        assertEquals(Links.Place.DOWNLOAD, Links.placeOf("https", "abc.r2.cloudflarestorage.com"));
        assertEquals(Links.Place.SYSTEM, Links.placeOf("mailto", null));
        assertEquals(Links.Place.BLOCKED, Links.placeOf("intent", "mellox.ai"));
        assertEquals(Links.Place.BLOCKED, Links.placeOf("file", null));
        assertEquals(Links.Place.BLOCKED, Links.placeOf(null, null));
    }

    @Test
    public void otherAppsOpenOnlyReturnPages() {
        assertTrue(Links.isReturn("https", "mellox.ai", "/api/integrations/meta/callback"));
        assertTrue(Links.isReturn("https", "mellox.ai", "/app/social/connected"));
        assertFalse(Links.isReturn("https", "mellox.ai", "/projects"));
        assertFalse(Links.isReturn("https", "evil.com", "/api/integrations/meta/callback"));
        assertFalse(Links.isReturn("https", "mellox.ai", null));
    }

    @Test
    public void fileNamesStayInTheirFolder() {
        assertEquals("-etc-passwd", Links.safeName("../etc/passwd"));
        assertEquals("post.jpg", Links.safeName("post.jpg"));
        assertEquals("mellox-file", Links.safeName("..."));
        assertEquals("mellox-file", Links.safeName(null));
    }
}
