export type Keys = {
 createdAt: string;
 updatedAt: string;
 userId: string;
 boxPub: string;
 signPub: string;
 encAccountKey: string;
 accountKeyIv: string;
 encAccountKeyRec: string | null;
 accountKeyIvRec: string | null;
 encBoxPriv: string;
 boxPrivIv: string;
 encSignPriv: string;
 signPrivIv: string;
}

export type KeysInput = {
 userId: string;
 boxPub: string;
 signPub: string;
 encAccountKey: string;
 accountKeyIv: string;
 encAccountKeyRec?: string | null | undefined;
 accountKeyIvRec?: string | null | undefined;
 encBoxPriv: string;
 boxPrivIv: string;
 encSignPriv: string;
 signPrivIv: string;
}
